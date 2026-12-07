import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { GlanceError } from './errors.js'
import type { Platform, SourceKind } from './types.js'

export type Target =
  | { type: 'url'; url: string; platform: Platform; kind: SourceKind; id: string | null }
  | { type: 'file'; path: string }

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|avi|mpe?g|ogv|3gp)$/i
const AUDIO_EXT = /\.(mp3|m4a|wav|ogg|opus|flac|aac)$/i
/** Query parameters that only track the click and never change the video. */
const TRACKING = /^(utm_.*|si|feature|igsh|igshid|is_from_webapp|sender_device|ref|ref_src|fbclid|gclid|s|t_?)$/i

/** Remove tracking parameters, keep the ones that choose the video (like YouTube's v). */
export function cleanUrl(u: URL): string {
  const out = new URL(u.toString())
  for (const k of [...out.searchParams.keys()]) if (TRACKING.test(k)) out.searchParams.delete(k)
  out.hash = ''
  return out.toString()
}

/** Work out what a link or path points at, without any network access. */
export function resolveTarget(input: string): Target {
  const raw = input.trim()
  if (!raw) throw new GlanceError('invalid_url', 'No link or file was given.', { param: 'url' })

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    const p = resolve(raw.startsWith('file:') ? new URL(raw).pathname : raw)
    if (existsSync(p) && statSync(p).isFile()) return { type: 'file', path: p }
    // "youtube.com/shorts/..." without a scheme is still a link.
    if (/^[\w-]+(\.[\w-]+)+\//.test(raw)) return resolveTarget(`https://${raw}`)
    throw new GlanceError('not_found', `No file at ${p}, and it is not a link.`, { param: 'url' })
  }

  let u: URL
  try { u = new URL(raw) } catch { throw new GlanceError('invalid_url', `Not a valid link: ${raw}`, { param: 'url' }) }
  if (u.protocol === 'file:') return resolveTarget(decodeURIComponent(u.pathname))
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new GlanceError('invalid_url', `Only http and https links are supported, not ${u.protocol}`, { param: 'url' })

  const host = u.hostname.replace(/^(www|m|mobile|vm|vt)\./, '').toLowerCase()
  const path = u.pathname
  const url = cleanUrl(u)
  const m = (re: RegExp) => path.match(re)?.[1] ?? null

  if (host === 'youtu.be') return { type: 'url', url, platform: 'youtube', kind: 'video', id: path.slice(1) || null }
  if (host.endsWith('youtube.com')) {
    if (path.startsWith('/shorts/')) return { type: 'url', url, platform: 'youtube', kind: 'short', id: m(/^\/shorts\/([\w-]+)/) }
    if (path.startsWith('/live/')) return { type: 'url', url, platform: 'youtube', kind: 'live_replay', id: m(/^\/live\/([\w-]+)/) }
    if (path.startsWith('/clip/')) return { type: 'url', url, platform: 'youtube', kind: 'clip', id: m(/^\/clip\/([\w-]+)/) }
    return { type: 'url', url, platform: 'youtube', kind: 'video', id: u.searchParams.get('v') }
  }
  if (host.endsWith('instagram.com')) {
    const id = m(/^\/(?:reels?|p|tv)\/([\w-]+)/)
    return { type: 'url', url, platform: 'instagram', kind: /^\/reels?\//.test(path) ? 'reel' : 'video', id }
  }
  if (host.endsWith('tiktok.com')) return { type: 'url', url, platform: 'tiktok', kind: 'short', id: m(/\/video\/(\d+)/) }
  if (host === 'x.com' || host === 'twitter.com') return { type: 'url', url, platform: 'x', kind: 'video', id: m(/\/status\/(\d+)/) }
  if (host.endsWith('vimeo.com')) return { type: 'url', url, platform: 'vimeo', kind: 'video', id: m(/\/(\d+)/) }
  if (VIDEO_EXT.test(path) || AUDIO_EXT.test(path)) return { type: 'url', url, platform: 'web', kind: 'file', id: null }
  return { type: 'url', url, platform: 'web', kind: 'video', id: null }
}

export const isAudioPath = (p: string) => AUDIO_EXT.test(p)
