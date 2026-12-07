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
    for (const f of frames) {
      // Two passes: the frame as-is, and grayscale with more contrast. Keep the more confident reading of each line.
      const lines: Line[] = []
      const extra = await contrast(f.image_path)
      for (const img of [f.image_path, extra]) {
        if (!img) continue
        const { data } = await worker.recognize(img, {}, { blocks: true }).finally(() => { if (img === extra) rmSync(img, { force: true }) })
        for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
          const text = l.text.replace(/\s+/g, ' ').trim()
          if (l.confidence < 55 || !text) continue
          const same = lines.find(x => overlap(x.box, l.bbox) > 0.5)
          if (same) { if (l.confidence > same.conf) Object.assign(same, { text, conf: l.confidence }) }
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
        if ([...seen.keys()].some(o => o.length > key.length && o.includes(key))) continue
        const item: OnScreenText = { t: f.t, text: l.text, kind: kindOf(l, f, lines.length) }
        seen.set(key, item)
        out.push(item)
      }
    }
    return out
  } finally {
    await worker.terminate()
  }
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
      if (vOverlap > 0.6 * h && gap > -h && gap < 1.5 * h) {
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

async function contrast(path: string): Promise<string | null> {
  const out = path.replace(/\.jpg$/, '.ocr.png')
  const r = await run(bin.ffmpeg, ['-v', 'error', '-y', '-i', path, '-vf', 'format=gray,eq=contrast=1.6', out], { timeoutMs: 60_000 })
  return r.code === 0 ? out : null
}
