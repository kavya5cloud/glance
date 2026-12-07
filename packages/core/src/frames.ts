import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { GlanceError } from './errors.js'
import { extract, timecode } from './keyframes.js'
import { mediaOf } from './store.js'
import type { Watch } from './types.js'

export type FramesOptions = { at?: number[]; from?: number; to?: number; every?: number; width?: number }
export type Frame = { t: number; timecode: string; image_path: string; image_url: string; width: number; height: number }

const MAX = 24

/** Times for a frames request: exact times, or a range spread evenly when it would give more than 24. */
export function frameTimes(w: Pick<Watch, 'span' | 'source'>, o: FramesOptions): number[] {
  const lo = w.span.start, hi = w.span.end || w.source.duration_s
  const bad = (p: string, m: string) => new GlanceError('invalid_request', m, { param: p })
  let ts: number[]
  if (o.at?.length) {
    if (o.at.length > MAX) throw bad('at', `Ask for at most ${MAX} times.`)
    ts = o.at
  } else if (o.from !== undefined || o.to !== undefined) {
    const a = o.from ?? lo, b = o.to ?? hi, every = o.every ?? 1
    if (!(b > a)) throw bad('to', 'to must be after from.')
    if (!(every > 0)) throw bad('every', 'every must be more than 0.')
    const n = Math.floor((b - a) / every) + 1
    ts = n <= MAX ? Array.from({ length: n }, (_, k) => a + k * every) : Array.from({ length: MAX }, (_, k) => a + (k * (b - a)) / (MAX - 1))
  } else throw bad('at', 'Give at, or from and to.')
  for (const t of ts) if (!(t >= lo - 0.01 && t <= hi + 0.01)) throw bad('at', `${t} s is outside the watched part (${lo}–${hi} s).`)
  return ts.map(t => Math.min(Math.max(t, lo), Math.max(lo, hi - 0.05)))
}

/** Save frames from a watched video at given times. */
export async function frames(w: Watch, o: FramesOptions): Promise<Frame[]> {
  const width = o.width ?? 768
  if (!(Number.isInteger(width) && width >= 256 && width <= 1920)) throw new GlanceError('invalid_request', 'width must be a whole number from 256 to 1920.', { param: 'width' })
  const file = mediaOf(w)
  const ts = frameTimes(w, o)
  // Downloads of part of a video start at 0; local files keep their own times.
  const offset = w.source.platform === 'upload' ? 0 : w.span.start
  const ar = w.keyframes[0] ? w.keyframes[0].width / Math.max(1, w.keyframes[0].height) : null
  const dir = join(w.dir, 'frames', `extra_${Date.now()}`)
  mkdirSync(dir, { recursive: true })
  const out = await extract(file, ts.map(t => t - offset), dir, width, ar)
  return out.map((f, k) => ({ ...f, t: Math.round(ts[k] * 100) / 100, timecode: timecode(ts[k]) }))
}
