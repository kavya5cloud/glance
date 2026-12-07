import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { bin, run } from './exec.js'
import type { Keyframe, OnScreenText } from './types.js'
import { modelsDir } from './paths.js'

// Whisper language code → Tesseract language data.
const TESS: Record<string, string> = { en: 'eng', es: 'spa', fr: 'fra', de: 'deu', it: 'ita', pt: 'por', nl: 'nld', pl: 'pol', tr: 'tur', ru: 'rus', uk: 'ukr', id: 'ind', vi: 'vie', sv: 'swe', da: 'dan', no: 'nor', fi: 'fin', cs: 'ces', ro: 'ron', hu: 'hun', el: 'ell', hi: 'hin', ja: 'jpn', ko: 'kor', zh: 'chi_sim', ar: 'ara', th: 'tha', he: 'heb' }

export type Line = { text: string; conf: number; box: { x0: number; y0: number; x1: number; y1: number } }

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** Real words, not OCR noise from textures: at least two letters in a row, mostly letters and digits. */
const wordy = (s: string) => {
  const t = s.trim()
  if (t.length < 3 || !/\p{L}{3,}/u.test(t)) return false
  const good = (t.match(/[\p{L}\p{N}\s.,!?'’%$€£:&+-]/gu) ?? []).length
  return good / t.length > 0.85
}

/** Platform interface text: handles, counts, buttons. */
const UI = /^@[\w.]+$|^(follow|following|like|share|comment|save|reply|subscribe|original audio|sponsored)$|^\d+(\.\d+)?[kmb]?$/i

/** Decide what kind of text a line is from where it sits and what it says. */
export function kindOf(line: Line, frame: { width: number; height: number }, linesInFrame: number): OnScreenText['kind'] {
  const t = line.text.trim()
  if (UI.test(t) || /@[\w.]{3,}/.test(t) && t.split(' ').length <= 3) return 'ui'
  if (linesInFrame >= 4) return 'slide'
  const cy = (line.box.y0 + line.box.y1) / 2 / frame.height
  if (cy > 0.55 || cy < 0.22) return 'caption'
  return 'scene'
}

/** Read text from keyframes on this machine (Tesseract). Free; the first run downloads about 10 MB of language data. */
export async function readText(frames: Keyframe[], language?: string | null): Promise<OnScreenText[]> {
  if (!frames.length) return []
  const { createWorker, PSM } = await import('tesseract.js')
  const langs = ['eng', ...(language && TESS[language] && TESS[language] !== 'eng' ? [TESS[language]] : [])].join('+')
  const worker = await createWorker(langs, 1, { cachePath: join(modelsDir(), 'tesseract'), logger: () => {}, errorHandler: () => {} })
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, debug_file: '/dev/null' } as any)
    const out: OnScreenText[] = []
    const seen = new Map<string, OnScreenText>()
    const conf = new Map<OnScreenText, number>()
    for (const f of frames) {
      // Two passes: the frame as-is, and grayscale with more contrast. Keep the more confident reading of each line.
      const lines: Line[] = []
      // Three readings: as-is; grayscale with more contrast; and only the bright pixels as black on white,
      // which is how white captions (the norm on Reels and TikTok) read best.
      const extras = [await prep(f.image_path, 'contrast', 'format=gray,eq=contrast=1.6'), await prep(f.image_path, 'white', "format=gray,lutyuv=y='if(gt(val,190),0,255)'")]
      for (const img of [f.image_path, ...extras]) {
        if (!img) continue
        const { data } = await worker.recognize(img, {}, { blocks: true }).finally(() => { if (img !== f.image_path) rmSync(img, { force: true }) })
        for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
          const text = l.text.replace(/\s+/g, ' ').trim()
          if (l.confidence < 55 || !text) continue
          const same = lines.find(x => overlap(x.box, l.bbox) > 0.5)
          if (same) mergeReadings(same, { text, conf: l.confidence, box: l.bbox })
          else lines.push({ text, conf: l.confidence, box: l.bbox })
        }
      }
      lines.sort((p, q) => p.box.y0 - q.box.y0 || p.box.x0 - q.box.x0)
      joinSameLine(lines)
      for (let k = lines.length - 1; k >= 0; k--) if (lines[k].conf < 70 && !(lines[k].conf >= 55 && lines[k].text.length >= 8) || !wordy(lines[k].text)) lines.splice(k, 1)
      // A partial reading of a longer line ("redient pa" inside "3-ingredient pancakes") is noise.
      const keys = lines.map(l => norm(l.text))
      for (const [k, l] of lines.entries()) {
        const key = keys[k]
        if (!key || seen.has(key)) continue
        if (keys.some((o, j) => j !== k && o.length > key.length && o.includes(key))) continue
        // The same text read slightly differently in another frame ("oat flou" / "oat flour"): keep one, the fuller reading.
        const twin = [...seen.entries()].find(([o]) => (o.length > key.length && o.includes(key)) || similarity(o, key) >= 0.8)
        if (twin) {
          const [o, item] = twin
          if (key.length > o.length && conf.get(item)! <= l.conf + 10) { item.text = l.text; seen.delete(o); seen.set(key, item); conf.set(item, l.conf) }
          continue
        }
        const item: OnScreenText = { t: f.t, text: l.text, kind: kindOf(l, f, lines.length) }
        seen.set(key, item)
        conf.set(item, l.conf)
        out.push(item)
      }
    }
    return out
  } finally {
    await worker.terminate()
  }
}

/** Two readings of the same place: keep the fuller text unless it is much less confident, and cover both boxes. */
export function mergeReadings(into: Line, other: Line) {
  const better = other.text.length > into.text.length * 1.2 ? other.conf > into.conf - 15 : other.conf > into.conf && other.text.length >= into.text.length * 0.8
  if (better) { into.text = other.text; into.conf = other.conf }
  into.box = { x0: Math.min(into.box.x0, other.box.x0), y0: Math.min(into.box.y0, other.box.y0), x1: Math.max(into.box.x1, other.box.x1), y1: Math.max(into.box.y1, other.box.y1) }
}

/** Sparse-text mode can split one caption into pieces side by side; join pieces on the same text line. */
export function joinSameLine(lines: Line[]) {
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i].box, b = lines[j].box
      const h = Math.min(a.y1 - a.y0, b.y1 - b.y0)
      const vOverlap = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
      const [l, r] = a.x0 <= b.x0 ? [lines[i], lines[j]] : [lines[j], lines[i]]
      const gap = r.box.x0 - l.box.x1
      if (vOverlap > 0.6 * h && gap < 1.5 * h) {
        if (gap < -0.3 * h) { mergeReadings(lines[i], lines[j]); lines.splice(j, 1); j = i; continue } // overlapping readings, not neighbours
        lines[i] = { text: `${l.text}${gap < 0.3 * h ? '' : ' '}${r.text}`, conf: Math.min(l.conf, r.conf), box: { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } }
        lines.splice(j, 1)
        j = i
      }
    }
  }
}

const overlap = (a: Line['box'], b: Line['box']) => {
  const w = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), h = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
  const area = (r: Line['box']) => Math.max(1, (r.x1 - r.x0) * (r.y1 - r.y0))
  return (w * h) / Math.min(area(a), area(b))
}

async function prep(path: string, name: string, filter: string): Promise<string | null> {
  const out = path.replace(/\.jpg$/, `.${name}.png`)
  const r = await run(bin.ffmpeg, ['-v', 'error', '-y', '-i', path, '-vf', filter, out], { timeoutMs: 60_000 })
  return r.code === 0 ? out : null
}

/** How alike two strings are, 0–1 (1 minus edit distance over length). */
export function similarity(a: string, b: string): number {
  if (a === b) return 1
  if (!a.length || !b.length) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length)
}
