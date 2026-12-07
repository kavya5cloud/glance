import { randomBytes } from 'node:crypto'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { download } from './download.js'
import { GlanceError } from './errors.js'
import { choose, extract, sample, timecode as tc } from './keyframes.js'
import { probeFile, probeUrl } from './probe.js'
import { isAudioPath, resolveTarget } from './source.js'
import type { Source, Watch, WatchOptions } from './types.js'

export const defaultDataDir = () => process.env.GLANCE_HOME ? join(process.env.GLANCE_HOME, 'watches') : join(homedir(), '.glance', 'watches')
export const newId = (prefix: string) => `${prefix}_${randomBytes(9).toString('base64url')}`

function check(o: WatchOptions) {
  const bad = (param: string, msg: string) => new GlanceError('invalid_request', msg, { param })
  if (o.start !== undefined && !(o.start >= 0)) throw bad('start', 'start must be 0 or more seconds.')
  if (o.end !== undefined && !(o.end > (o.start ?? 0))) throw bad('end', 'end must be after start.')
  if (o.keyframes !== undefined && !(Number.isInteger(o.keyframes) && o.keyframes >= 0 && o.keyframes <= 24)) throw bad('keyframes', 'keyframes must be a whole number from 0 to 24.')
  if (o.width !== undefined && !(Number.isInteger(o.width) && o.width >= 256 && o.width <= 1920)) throw bad('width', 'width must be a whole number from 256 to 1920.')
}

/**
 * Watch a video link or a local file: find the key moments and save them as images.
 * Words (transcript, on-screen text, summary) come in milestone 2.
 */
export async function watch(input: string, opts: WatchOptions = {}): Promise<Watch> {
  check(opts)
  const max = opts.keyframes ?? 6, width = opts.width ?? 768, limit = opts.maxDurationS ?? 3 * 3600
  const say = opts.onProgress ?? (() => {})
  const target = resolveTarget(input)
  const id = newId('wt')
  const dir = join(opts.dataDir ?? defaultDataDir(), id)
  mkdirSync(dir, { recursive: true })

  try {
    let source: Source, file: string, aspect: number | null = null, hasVideo = true, hasAudio = true

    if (target.type === 'file') {
      say('reading file')
      const m = await probeFile(target.path)
      file = target.path; hasVideo = m.hasVideo; hasAudio = m.hasAudio
      aspect = m.width && m.height ? m.width / m.height : null
      source = { url: `file://${target.path}`, platform: 'upload', kind: 'file', title: m.title ?? basename(target.path), author: null, published_at: null, duration_s: round(m.duration) }
      if (isAudioPath(target.path)) hasVideo = false
    } else {
      say('looking up the link')
      const m = await probeUrl(target)
      source = m.source
      const span = (opts.end ?? source.duration_s) - (opts.start ?? 0)
      if (source.duration_s && span > limit) throw new GlanceError('video_too_long', `This video is ${Math.round(source.duration_s / 60)} minutes; the limit is ${Math.round(limit / 60)}. Watch part of it with start and end.`, { param: 'url' })
      say('downloading', 0)
      file = await download(target.url, dir, { start: opts.start, end: opts.end, onProgress: f => say('downloading', f) })
      // A partial download starts at 0; times are shifted back to the original video below.
      const f = await probeFile(file, target.url)
      hasVideo = f.hasVideo; hasAudio = f.hasAudio
      aspect = f.width && f.height ? f.width / f.height : m.width && m.height ? m.width / m.height : null
      if (!source.duration_s) source.duration_s = round(f.duration + (opts.start ?? 0))
    }

    const partial = target.type === 'url' && (opts.start !== undefined || opts.end !== undefined)
    const offset = partial ? opts.start ?? 0 : 0
    const start = partial ? 0 : opts.start ?? 0
    const end = partial ? Math.max(0.1, (opts.end ?? source.duration_s) - offset) : Math.min(opts.end ?? source.duration_s, source.duration_s)
    if (target.type === 'file' && source.duration_s - (opts.start ?? 0) > limit && opts.end === undefined) throw new GlanceError('video_too_long', `This file is ${Math.round(source.duration_s / 60)} minutes; the limit is ${Math.round(limit / 60)}. Watch part of it with start and end.`)
    if (start >= end && source.duration_s) throw new GlanceError('invalid_request', `start is past the end of the video (${round(source.duration_s)} s).`, { param: 'start' })

    let keyframes: Watch['keyframes'] = []
    if (hasVideo && max > 0) {
      say('finding key moments')
      const samples = await sample(file, start, end)
      const picks = choose(samples, max)
      say('saving frames')
      const frames = await extract(file, picks.map(p => samples[p.i].t), join(dir, 'frames'), width, aspect)
      keyframes = frames.map((f, k) => ({ ...f, index: k, t: round(f.t + offset), timecode: tc(f.t + offset), scene_score: round(Math.min(1, picks[k].score)) }))
    }

    const watched = Math.max(0, end - start)
    const w: Watch = {
      id, object: 'watch', status: 'completed', source,
      summary: null, keyframes, transcript: null, on_screen_text: [],
      audio: { present: hasAudio, speech: null, music: null },
      memory_id: null,
      usage: { minutes: round(watched / 60) },
      span: { start: round(start + offset), end: round(end + offset) },
      dir,
      created_at: new Date().toISOString(),
    }
    // The downloaded video is only needed while processing.
    if (target.type === 'url') rmSync(file, { force: true })
    writeFileSync(join(dir, 'watch.json'), JSON.stringify(w, null, 2))
    say('done', 1)
    return w
  } catch (e) {
    rmSync(dir, { recursive: true, force: true })
    throw e
  }
}

const round = (n: number) => Math.round(n * 100) / 100
