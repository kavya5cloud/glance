import type { Watch } from './types.js'

const words = (s: string, n: number) => {
  const w = s.split(/\s+/).filter(Boolean)
  return w.length > n ? `${w.slice(0, n).join(' ')}…` : w.join(' ')
}
const cleanCaption = (s: string) => s.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim()

/**
 * A short summary built from the video's own words: the post caption, the opening speech and the
 * main on-screen text. No model is called; the agent that reads it writes the real summary.
 */
export function extractiveSummary(w: Pick<Watch, 'source' | 'transcript' | 'on_screen_text' | 'keyframes'>): string {
  const parts: string[] = []
  const cap = w.source.description ? cleanCaption(w.source.description) : ''
  if (cap && cap !== w.source.title) parts.push(`Post caption: “${words(cap, 40)}”`)
  const speech = w.transcript?.segments.map(s => s.text).join(' ') ?? ''
  if (speech) parts.push(`Speech opens: “${words(speech, 60)}”`)
  const screen = w.on_screen_text.filter(t => t.kind !== 'ui').slice(0, 6).map(t => t.text)
  if (screen.length) parts.push(`On screen: ${screen.map(t => `“${t}”`).join(', ')}`)
  if (!speech && !screen.length) parts.push(w.keyframes.length ? `No speech or text; ${w.keyframes.length} key moments in the frames.` : 'No speech, text or picture was found.')
  return parts.join('\n')
}

/** The text an agent reads first: what was watched and what is in it, with timestamps. */
export function digest(w: Watch, maxSegments = 40): string {
  const s = w.source, mm = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
  const lines = [
    `Watched: ${s.title ? `"${s.title}"` : 'an untitled video'}${s.author ? ` by ${s.author}` : ''} (${mm(s.duration_s)}, ${s.platform} ${s.kind})`,
    w.span.start > 0 || w.span.end < s.duration_s - 0.5 ? `Watched part: ${mm(w.span.start)}–${mm(w.span.end)}` : '',
    `Watch id: ${w.id}`,
    '',
    w.summary ?? '',
  ]
  if (w.keyframes.length) lines.push('', `Key moments (${w.keyframes.length} frames attached):`, ...w.keyframes.map(k => `  ${k.timecode}  frame ${k.index + 1}`))
  if (w.transcript) {
    const segs = w.transcript.segments
    lines.push('', `Transcript (${w.transcript.language}, from ${w.transcript_source === 'whisper' ? 'speech recognition' : w.transcript_source === 'auto_captions' ? 'the site’s automatic captions' : 'the creator’s captions'}):`)
    lines.push(...segs.slice(0, maxSegments).map(g => `  ${mm(g.start)}  ${g.text}`))
    if (segs.length > maxSegments) lines.push(`  … ${segs.length - maxSegments} more lines. Use ask to search them.`)
  } else if (w.audio.present) lines.push('', 'No speech found (music or ambient sound only).')
  else lines.push('', 'The video has no sound.')
  const screen = w.on_screen_text.filter(t => t.kind !== 'ui')
  if (screen.length) lines.push('', 'Text on screen:', ...screen.map(t => `  ${mm(t.t)}  [${t.kind}] ${t.text}`))
  return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n').trim()
}
