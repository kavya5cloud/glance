import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { GlanceError } from './errors.js'
import { bin, run } from './exec.js'
import type { Keyframe } from './types.js'

const S = 32 // samples are SxS grayscale thumbnails
const CUT = 0.3 // a change score above this starts a new scene
const DUP = 0.045 // frames closer than this are near-duplicates

export type Sample = { t: number; px: Uint8Array; mean: number; std: number; score: number; sharp?: number }

export const timecode = (t: number) => {
  const s = Math.max(0, Math.floor(t)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`
}

/** How different two samples look, 0–1: a mix of pixel difference and brightness-histogram difference. */
export function difference(a: Uint8Array, b: Uint8Array): number {
  let px = 0
  const ha = new Float64Array(16), hb = new Float64Array(16)
  for (let i = 0; i < a.length; i++) { px += Math.abs(a[i] - b[i]); ha[a[i] >> 4]++; hb[b[i] >> 4]++ }
  let hist = 0
  for (let k = 0; k < 16; k++) hist += Math.abs(ha[k] - hb[k])
  return Math.min(1, 0.5 * (px / a.length / 255) * 2.5 + 0.5 * (hist / (2 * a.length)))
}

/** Sample small grayscale frames across [start, end) and score each one's change from the one before. */
export async function sample(file: string, start: number, end: number): Promise<Sample[]> {
  const len = Math.max(0.1, end - start)
  const fps = Math.min(4, Math.max(0.2, 600 / len)) // at most ~600 samples, whatever the length
  const r = await run(bin.ffmpeg, [
    '-v', 'error', '-ss', String(start), '-t', String(len), '-i', file, '-an', '-sn',
    '-vf', `fps=${fps.toFixed(4)},scale=${S}:${S}:flags=area,format=gray`, '-f', 'rawvideo', 'pipe:1',
  ], { timeoutMs: 20 * 60_000 })
  if (r.code !== 0) throw new GlanceError('processing_failed', `ffmpeg couldn't read frames: ${r.stderr.trim().split('\n').pop()}`)
  const n = Math.floor(r.stdout.length / (S * S))
  const out: Sample[] = []
  for (let k = 0; k < n; k++) {
    const px = new Uint8Array(r.stdout.buffer, r.stdout.byteOffset + k * S * S, S * S)
    let sum = 0, sq = 0
    for (const v of px) { sum += v; sq += v * v }
    const mean = sum / px.length
    // Edge strength: motion blur and soft focus lower it.
    let g = 0
    for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) { const i = y * S + x; g += Math.abs(px[i] - px[i + 1]) + Math.abs(px[i] - px[i + S]) }
    const sharp = g / ((S - 1) * (S - 1) * 2 * 255)
    out.push({ sharp, t: start + (k + 0.5) / fps, px, mean: mean / 255, std: Math.sqrt(Math.max(0, sq / px.length - mean * mean)) / 255, score: k ? difference(px, out[k - 1].px) : 1 })
  }
  return out
}

/** A frame worth showing: not black, not blank. Higher is better. */
const quality = (s: Sample) => (s.mean < 0.06 || s.mean > 0.97 ? 0 : 1) * (0.2 + s.std) * (0.15 + Math.min(1, (s.sharp ?? 0.1) * 6))

/**
 * Choose up to max sample indices: one per scene (the clearest frame of the scene's middle part),
 * preferring big scene changes, then extra frames through the longest scenes. Always time-ordered.
 */
export function choose(samples: Sample[], max: number): { i: number; score: number }[] {
  if (!samples.length || max <= 0) return []
  // 1. split into scenes
  const scenes: { a: number; b: number; cut: number }[] = []
  let a = 0
  for (let k = 1; k <= samples.length; k++) {
    if (k === samples.length || samples[k].score > CUT) { scenes.push({ a, b: k, cut: samples[a].score }); a = k }
  }
  /** Frames of [lo, hi) from best to worst: clear, sharp frames first, then nearer the middle (fades and cuts sit at the edges). */
  const ranked = (lo: number, hi: number) => {
    const mid = (lo + hi - 1) / 2, half = Math.max(1, (hi - lo) / 2)
    const out: number[] = []
    for (let k = lo; k < hi; k++) out.push(k)
    const val = (k: number) => quality(samples[k]) * (1 - 0.35 * Math.abs(k - mid) / half)
    return out.sort((p, q) => val(q) - val(p))
  }
  // 2. one frame per scene; bigger changes and longer scenes go first
  const total = samples.length
  const order = scenes
    .map(sc => ({ ...sc, rank: Math.min(1, sc.cut) + (sc.b - sc.a) / total }))
    .sort((p, q) => q.rank - p.rank)
  const picked: { i: number; score: number }[] = []
  // Frames must look different and be spread out in time: handheld motion can look like many quick cuts.
  const gap = Math.max(1, Math.floor(total / (max * 2.5)))
  const tooClose = (i: number) => picked.some(p => Math.abs(p.i - i) < gap || difference(samples[p.i].px, samples[i].px) < DUP)
  const usable = (i: number) => quality(samples[i]) > 0 || scenes.length === 1
  for (const sc of order) {
    if (picked.length >= max) break
    const i = ranked(sc.a, sc.b).find(k => usable(k) && !tooClose(k))
    if (i !== undefined) picked.push({ i, score: 0 })
  }
  // 3. fill: split the longest stretch between frames already used (picked, or skipped as unusable)
  const skipped: number[] = []
  for (let guard = 0; picked.length < max && guard < max * 4; guard++) {
    const bounds = [-1, ...[...picked.map(p => p.i), ...skipped].sort((p, q) => p - q), total]
    let gi = 0, gl = 0
    for (let k = 0; k < bounds.length - 1; k++) { const l = bounds[k + 1] - bounds[k]; if (l > gl) { gl = l; gi = k } }
    if (gl < 3) break
    const i = ranked(bounds[gi] + 1, bounds[gi + 1])[0]
    if (tooClose(i) || quality(samples[i]) === 0) { skipped.push(i); continue }
    picked.push({ i, score: 0 })
  }
  // scene_score: 1 for the first keyframe, then how different each one looks from the keyframe before it.
  picked.sort((p, q) => p.i - q.i)
  return picked.map((p, k) => ({ i: p.i, score: k ? difference(samples[picked[k - 1].i].px, samples[p.i].px) : 1 }))
}

/** Save full-size JPEGs for the chosen times. */
export async function extract(file: string, times: number[], dir: string, width: number, aspect: number | null): Promise<Omit<Keyframe, 'scene_score' | 'index'>[]> {
  mkdirSync(dir, { recursive: true })
  const height = aspect ? Math.round(width / aspect / 2) * 2 : 0
  const out: Omit<Keyframe, 'scene_score' | 'index'>[] = []
  const jobs = times.map((t, k) => async () => {
    const path = join(dir, `${String(k).padStart(2, '0')}_${t.toFixed(2)}.jpg`)
    const r = await run(bin.ffmpeg, ['-v', 'error', '-y', '-ss', t.toFixed(3), '-i', file, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '3', path], { timeoutMs: 120_000 })
    if (r.code !== 0) throw new GlanceError('processing_failed', `ffmpeg couldn't save the frame at ${timecode(t)}.`)
    out[k] = { t: Math.round(t * 100) / 100, timecode: timecode(t), image_path: path, image_url: `file://${path}`, width, height }
  })
  // four at a time
  for (let k = 0; k < jobs.length; k += 4) await Promise.all(jobs.slice(k, k + 4).map(j => j()))
  return out
}
