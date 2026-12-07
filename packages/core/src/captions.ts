import type { TranscriptSegment } from './types.js'

export type CaptionTrack = { lang: string; url: string; ext: string; auto: boolean }

type Tracks = Record<string, { url: string; ext: string; name?: string }[]> | undefined

/**
 * Choose captions: the creator's own first, then the site's automatic captions in the video's own
 * language (never machine translations).
 */
export function pickCaptions(subs: Tracks, auto: Tracks, videoLang?: string | null): CaptionTrack | null {
  const base = (l: string) => l.toLowerCase().split(/[-_]/)[0]
  const vl = videoLang ? base(videoLang) : null
  const pickFmt = (list: { url: string; ext: string }[]) => list.find(f => f.ext === 'vtt') ?? list.find(f => f.ext === 'srt')
  const from = (tracks: Tracks, isAuto: boolean): CaptionTrack | null => {
    if (!tracks) return null
    let langs = Object.keys(tracks).filter(l => l !== 'live_chat' && pickFmt(tracks[l]))
    if (isAuto) {
      // Automatic captions list every translation; the original is marked "-orig", or matches the video's language.
      const orig = langs.filter(l => l.endsWith('-orig'))
      langs = orig.length ? orig : vl ? langs.filter(l => base(l) === vl) : []
    }
    if (!langs.length) return null
    const l = (vl && langs.find(x => base(x) === vl)) || langs.find(x => base(x) === 'en') || langs[0]
    const f = pickFmt(tracks[l])!
    return { lang: base(l.replace(/-orig$/, '')), url: f.url, ext: f.ext, auto: isAuto }
  }
  return from(subs, false) ?? from(auto, true)
}

const ts = (s: string) => {
  const m = s.trim().replace(',', '.').match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN
}

const clean = (t: string) => t
  .replace(/<\d{2}:\d{2}[:.\d]*>/g, '') // word timing tags
  .replace(/<\/?[a-z][^>]*>/gi, '') // styling tags
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/\[(music|applause|laughter|música|musique)\]/gi, '')
  .replace(/\s+/g, ' ').trim()

/** Parse WebVTT or SRT into timed segments. Rolling captions, which repeat the previous line, are merged. */
export function parseCaptions(text: string): TranscriptSegment[] {
  const cues: TranscriptSegment[] = []
  for (const block of text.replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = block.split('\n')
    const k = lines.findIndex(l => l.includes('-->'))
    if (k < 0) continue
    const [a, b] = lines[k].split('-->')
    const start = ts(a), end = ts(b)
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue
    const body = lines.slice(k + 1).map(clean).filter(Boolean)
    if (body.length) cues.push({ start, end, text: body.join(' '), speaker: null })
  }
  // Rolling captions show "line 1 / line 1 line 2 / line 2 line 3": keep only the new words of each cue.
  const out: TranscriptSegment[] = []
  for (const c of cues) {
    const prev = out[out.length - 1]
    let t = c.text
    if (prev) {
      if (t === prev.text) { prev.end = Math.max(prev.end, c.end); continue }
      if (t.startsWith(prev.text)) t = t.slice(prev.text.length).trim()
      else {
        // overlap: the end of the previous cue is the start of this one
        const pw = prev.text.split(' '), cw = t.split(' ')
        for (let n = Math.min(pw.length, cw.length); n > 0; n--) {
          if (pw.slice(-n).join(' ') === cw.slice(0, n).join(' ')) { t = cw.slice(n).join(' '); break }
        }
      }
      if (!t) { prev.end = Math.max(prev.end, c.end); continue }
    }
    out.push({ start: round(c.start), end: round(c.end), text: t, speaker: null })
  }
  return joinShort(out)
}

/** Join tiny fragments into readable sentences of up to ~12 seconds. */
export function joinShort(segs: TranscriptSegment[]): TranscriptSegment[] {
  const out: TranscriptSegment[] = []
  for (const s of segs) {
    const p = out[out.length - 1]
    if (p && !/[.!?…]$/.test(p.text) && s.start - p.end < 1 && s.end - p.start < 12 && p.speaker === s.speaker) {
      p.text = `${p.text} ${s.text}`; p.end = s.end
    } else out.push({ ...s })
  }
  return out
}

const round = (n: number) => Math.round(n * 100) / 100

/** Download a caption track and parse it. Returns null if it can't be fetched. */
export async function fetchCaptions(track: CaptionTrack): Promise<TranscriptSegment[] | null> {
  try {
    const r = await fetch(track.url, { signal: AbortSignal.timeout(20_000) })
    if (!r.ok) return null
    const segs = parseCaptions(await r.text())
    return segs.length ? segs : null
  } catch { return null }
}
