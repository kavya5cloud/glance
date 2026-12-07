import { GlanceError } from './errors.js'
import { frames as getFrames, type Frame } from './frames.js'
import { timecode } from './keyframes.js'
import { bm25, timesIn } from './search.js'
import type { Watch } from './types.js'

export type Match = { t: number; end: number; timecode: string; text: string; source: 'transcript' | 'on_screen_text' | 'caption'; score: number }
export type AskResult = {
  object: 'answer_context'
  watch_id: string
  question: string
  /** The moments that best match the question, best first. */
  matches: Match[]
  /** Frames at the best moments, so the agent can look. */
  frames: (Frame & { from: 'keyframe' | 'new' })[]
  /** How the matches were found, for the agent. */
  note: string
}

/**
 * Find the parts of a watched video that answer a question: the matching speech and on-screen text,
 * with timestamps, and frames at those moments. The agent writes the answer from these; no model is called here.
 */
export async function ask(w: Watch, question: string, opts: { frames?: number; width?: number } = {}): Promise<AskResult> {
  const q = question.trim()
  if (!q) throw new GlanceError('invalid_request', 'Ask a question.', { param: 'question' })
  const nFrames = Math.min(4, Math.max(0, opts.frames ?? 3))

  const docs: Omit<Match, 'score' | 'timecode'>[] = [
    ...(w.transcript?.segments ?? []).map(s => ({ t: s.start, end: s.end, text: s.text, source: 'transcript' as const })),
    ...w.on_screen_text.filter(o => o.kind !== 'ui').map(o => ({ t: o.t, end: o.t, text: o.text, source: 'on_screen_text' as const })),
    ...(w.source.description ? [{ t: w.span.start, end: w.span.start, text: w.source.description, source: 'caption' as const }] : []),
  ]
  const scores = bm25(q, docs.map(d => d.text))
  const asked = timesIn(q)
  let note: string
  let ranked = docs.map((d, k) => ({ ...d, score: scores[k] }))

  if (asked.length) {
    // "What happens at 0:14?": everything near that time, nearest first.
    const near = (d: { t: number; end: number }) => Math.min(...asked.map(a => a >= d.t && a <= d.end ? 0 : Math.min(Math.abs(a - d.t), Math.abs(a - d.end))))
    ranked = ranked.filter(d => near(d) <= 6).map(d => ({ ...d, score: d.score + 10 - near(d) }))
    note = `Showing what is said and shown near ${asked.map(timecode).join(', ')}.`
  } else if (ranked.some(d => d.score > 0)) {
    ranked = ranked.filter(d => d.score > 0)
    note = 'These lines contain words from the question. Check the frames too: the answer may only be visible.'
  } else {
    // Nothing matches by words: give an overview so the agent can still look.
    ranked = ranked.filter(d => d.source !== 'caption').slice(0, 8).map(d => ({ ...d, score: 0 }))
    note = 'No speech or on-screen text matches the question. Here is an overview; the answer may only be visible in the frames.'
  }
  ranked.sort((a, b) => b.score - a.score || a.t - b.t)
  const matches = ranked.slice(0, 8).map(d => ({ ...d, t: r2(d.t), end: r2(d.end), score: r2(d.score), timecode: timecode(d.t) }))

  // Frames: at the best moments (or the times asked about, or spread over the video), reusing keyframes within 1.5 s.
  let at = asked.length ? asked : matches.length && matches[0].score > 0 ? matches.map(m => (m.t + m.end) / 2) : w.keyframes.map(k => k.t)
  at = at.filter((t, i) => at.findIndex(u => Math.abs(u - t) < 1) === i).slice(0, nFrames)
  const out: AskResult['frames'] = []
  const need: number[] = []
  for (const t of at) {
    const k = w.keyframes.find(k => Math.abs(k.t - t) < 1.5)
    if (k) out.push({ t: k.t, timecode: k.timecode, image_path: k.image_path, image_url: k.image_url, width: k.width, height: k.height, from: 'keyframe' })
    else need.push(t)
  }
  if (need.length) {
    try { out.push(...(await getFrames(w, { at: need, width: opts.width ?? w.keyframes[0]?.width })).map(f => ({ ...f, from: 'new' as const }))) }
    catch (e) { if (!(e instanceof GlanceError && e.code === 'not_found')) throw e; note += ' (The video file is no longer stored, so only existing keyframes are attached.)' }
  }
  out.sort((a, b) => a.t - b.t)
  return { object: 'answer_context', watch_id: w.id, question: q, matches, frames: out, note }
}
const r2 = (n: number) => Math.round(n * 100) / 100
