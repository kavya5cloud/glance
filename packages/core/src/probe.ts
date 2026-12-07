import { GlanceError } from './errors.js'
import { bin, run } from './exec.js'
import type { Target } from './source.js'
import type { Platform, Source, SourceKind } from './types.js'

import { pickCaptions, type CaptionTrack } from './captions.js'

export type Media = {
  source: Source; hasVideo: boolean; hasAudio: boolean; width: number | null; height: number | null
  /** The best caption track, if the video has one. */
  captions: CaptionTrack | null
  /** The video's language, if the site says. */
  language: string | null
  /** The post's caption or description text. */
  description: string | null
}

/** Turn yt-dlp's error text into one of Glance's error codes. */
export function ytdlpError(stderr: string, url: string): GlanceError {
  const line = stderr.split('\n').filter(l => l.includes('ERROR')).pop()?.replace(/^ERROR:\s*/, '') || stderr.trim().split('\n').pop() || 'unknown error'
  const s = stderr.toLowerCase()
  const has = (...k: string[]) => k.some(x => s.includes(x))
  if (has('unsupported url')) return new GlanceError('unsupported_source', `Glance can't read videos from this page: ${url}`, { param: 'url' })
  if (has('http error 429', 'too many requests', 'rate-limit', 'rate limit')) return new GlanceError('rate_limited', `The site is limiting requests: ${line}`)
  const blocked = `The site refused to serve this video to this network. Sites often block servers, cloud machines and VPNs; it usually works from a home connection. (${line})`
  if (/\bage[- ]?(restricted|gate|verification)|confirm your age|inappropriate for some users/.test(s))
    return new GlanceError('private_video', `This video is age-restricted. Download it while signed in and pass the file. (${line})`, { param: 'url' })
  if (has('not a bot', 'sign in to confirm')) return new GlanceError('source_blocked', blocked, { param: 'url' })
  if (has('private video', 'this video is private', 'login', 'log in', 'logged-in', 'sign in', 'members-only', 'members only', 'cookies', 'empty media response', 'requires authentication'))
    return new GlanceError('private_video', `This video needs a login, is private, or is age-restricted: ${line}`, { param: 'url' })
  if (has('video unavailable', 'removed', 'does not exist', 'http error 404', 'not found', 'no longer available'))
    return new GlanceError('private_video', `This video was removed or doesn't exist: ${line}`, { param: 'url' })
  if (has('http error 403', 'forbidden')) return new GlanceError('source_blocked', blocked, { param: 'url' })
  if (has('no video formats', 'no media found', 'there is no video')) return new GlanceError('invalid_url', `No video was found at this link: ${line}`, { param: 'url' })
  return new GlanceError('processing_failed', `Couldn't read the video: ${line}`)
}

const iso = (d?: string | null, ts?: number | null) => {
  if (ts) return new Date(ts * 1000).toISOString()
  if (d && /^\d{8}$/.test(d)) return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T00:00:00Z`
  return null
}

/** Look up a link's details without downloading it. */
export async function probeUrl(t: Extract<Target, { type: 'url' }>): Promise<Media> {
  const r = await run(bin.ytdlp, ['-J', '--no-playlist', '--no-warnings', '--socket-timeout', '20', t.url], { timeoutMs: 90_000 })
  if (r.code !== 0) throw ytdlpError(r.stderr, t.url)
  let j: any
  try { j = JSON.parse(r.stdout.toString()) } catch { throw new GlanceError('processing_failed', 'yt-dlp returned unreadable details.') }
  if (j._type === 'playlist') throw new GlanceError('invalid_url', 'This link is a playlist or a profile. Pass the link to one video.', { param: 'url' })
  const fmts: any[] = j.formats ?? [j]
  const hasVideo = fmts.some(f => f.vcodec && f.vcodec !== 'none') || !!j.width
  const hasAudio = fmts.some(f => f.acodec && f.acodec !== 'none') || j.acodec !== 'none'
  const platform: Platform = t.platform
  let kind: SourceKind = t.kind
  if (j.was_live || j.live_status === 'was_live') kind = 'live_replay'
  if (j.live_status === 'is_live') throw new GlanceError('unsupported_source', 'Live streams can be watched once they have ended.', { param: 'url' })
  return {
    hasVideo, hasAudio,
    width: j.width ?? null, height: j.height ?? null,
    captions: pickCaptions(j.subtitles, j.automatic_captions, j.language),
    language: typeof j.language === 'string' ? j.language.split('-')[0] : null,
    description: typeof j.description === 'string' && j.description.trim() ? j.description.trim().slice(0, 2000) : null,
    source: {
      url: t.url, platform, kind,
      title: j.title && j.title !== j.id ? String(j.title) : null,
      author: j.uploader ?? j.channel ?? j.creator ?? null,
      published_at: iso(j.upload_date, j.timestamp),
      duration_s: Number(j.duration) || 0,
    },
  }
}

/** Read a local file's details with ffprobe. */
export async function probeFile(path: string, origin = path): Promise<Pick<Media, 'hasVideo' | 'hasAudio' | 'width' | 'height'> & { duration: number; title: string | null }> {
  const r = await run(bin.ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path], { timeoutMs: 60_000 })
  if (r.code !== 0) throw new GlanceError('invalid_request', `This file is not a video or audio file ffmpeg can read: ${origin}`, { param: 'url' })
  const j = JSON.parse(r.stdout.toString())
  const streams: any[] = j.streams ?? []
  const v = streams.find(s => s.codec_type === 'video' && s.disposition?.attached_pic !== 1)
  const a = streams.find(s => s.codec_type === 'audio')
  if (!v && !a) throw new GlanceError('invalid_request', `No video or audio in ${origin}`, { param: 'url' })
  const duration = Number(j.format?.duration) || Number(v?.duration) || Number(a?.duration) || 0
  // Phone videos often store rotation instead of rotating pixels.
  const rot = Math.abs(Number(v?.side_data_list?.find((s: any) => s.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0)) % 180 === 90
  return {
    hasVideo: !!v, hasAudio: !!a, duration,
    width: v ? (rot ? v.height : v.width) : null, height: v ? (rot ? v.width : v.height) : null,
    title: j.format?.tags?.title ?? null,
  }
}
