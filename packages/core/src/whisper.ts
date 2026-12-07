import { GlanceError } from './errors.js'
import { bin, run } from './exec.js'
import { modelsDir } from './paths.js'
import type { Transcript, TranscriptSegment } from './types.js'

const RATE = 16000
const WINDOW = 600 // seconds of audio transcribed at a time, to bound memory

/** base: 77 MB, good speed/quality on a laptop. Set GLANCE_WHISPER_MODEL for tiny (faster) or small (better). */
const MODEL = () => process.env.GLANCE_WHISPER_MODEL || 'onnx-community/whisper-base_timestamped'

// Whisper language tokens, in the model's order.
const LANGS = 'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su'.split(' ')

/** Lines Whisper is known to invent over silence or music. */
const PHANTOM = /^(thank you\.?|thanks for watching!?|thank you for watching\.?|please subscribe\.?|subtitles by .*|\.+|♪+|\[.*\]|\(.*\))$/i

type Loaded = { asr: any; model: any; processor: any; tokenizer: any; Tensor: any }
let loading: Promise<Loaded> | null = null

/** Load Whisper once per process. The first call downloads the model (about 77 MB) into ~/.glance/models. */
function load(onProgress?: (stage: string, f?: number) => void): Promise<Loaded> {
  loading ??= (async () => {
    let tf: typeof import('@huggingface/transformers')
    try { tf = await import('@huggingface/transformers') } catch (e) {
      throw new GlanceError('missing_dependency', 'The speech model package is missing. Reinstall Glance.', { cause: e })
    }
    tf.env.cacheDir = modelsDir()
    const id = MODEL()
    const progress = (p: any) => { if (p.status === 'progress' && p.total > 1e6) onProgress?.('downloading speech model (first run only)', p.loaded / p.total) }
    // Downloads report "content-length" warnings that mean nothing to users.
    const warn = console.warn
    console.warn = (...a: unknown[]) => { if (!String(a[0]).includes('content-length')) warn(...a) }
    let asr: any
    try { asr = await tf.pipeline('automatic-speech-recognition', id, { dtype: 'q8', progress_callback: progress }) }
    catch (e) { throw new GlanceError('missing_dependency', `Couldn't load the speech model ${id}. Check the internet connection for the first run. (${(e as Error).message})`, { cause: e }) }
    finally { console.warn = warn }
    // The pipeline already holds the model, processor and tokenizer; language detection reuses them.
    const { model, processor, tokenizer } = asr
    return { asr, model, processor, tokenizer, Tensor: tf.Tensor }
  })()
  loading.catch(() => { loading = null })
  return loading
}

/** Decode [start, start+len) of a file's audio as 16 kHz mono floats. */
export async function audioWindow(file: string, start: number, len: number): Promise<Float32Array> {
  const r = await run(bin.ffmpeg, ['-v', 'error', '-ss', String(start), '-t', String(len), '-i', file, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], { timeoutMs: 10 * 60_000 })
  if (r.code !== 0) throw new GlanceError('processing_failed', `ffmpeg couldn't read the audio: ${r.stderr.trim().split('\n').pop()}`)
  const b = r.stdout
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length - (b.length % 4))))
}

/** Loudness of audio, 0–1 (root mean square). */
export const loudness = (a: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / Math.max(1, a.length)) }

/** Ask the model which language token comes first. */
async function detectLanguage(w: Loaded, audio: Float32Array): Promise<string> {
  const { input_features } = await w.processor(audio.subarray(0, 30 * RATE))
  const sot = w.tokenizer.model.tokens_to_ids.get('<|startoftranscript|>')
  const out = await w.model({ input_features, decoder_input_ids: new w.Tensor('int64', BigInt64Array.from([BigInt(sot)]), [1, 1]) })
  const V = out.logits.dims.at(-1), row = out.logits.data.slice(-V)
  let best = 0, bestV = -Infinity
  LANGS.forEach((l, k) => { const id = w.tokenizer.model.tokens_to_ids.get(`<|${l}|>`); if (id !== undefined && row[id] > bestV) { bestV = row[id]; best = k } })
  return LANGS[best]
}

type Word = { text: string; timestamp: [number, number | null] }

/** Group words into sentences: split at sentence ends, at pauses, and at about 12 seconds. */
export function groupWords(words: Word[], offset = 0): TranscriptSegment[] {
  const out: TranscriptSegment[] = []
  let cur: { start: number; end: number; words: string[] } | null = null
  const flush = () => {
    if (!cur) return
    const text = cur.words.join('').replace(/\s+/g, ' ').trim()
    if (text && !PHANTOM.test(text)) out.push({ start: r2(cur.start + offset), end: r2(cur.end + offset), text, speaker: null })
    cur = null
  }
  for (const w of words) {
    const s = w.timestamp[0], e = w.timestamp[1] ?? s + 0.3
    if (cur && (s - cur.end > 0.8 || e - cur.start > 12 || (/[.!?…。！？]$/.test(cur.words[cur.words.length - 1].trim()) && cur.end - cur.start > 1.5))) flush()
    if (!cur) cur = { start: s, end: e, words: [] }
    cur.words.push(w.text)
    cur.end = e
  }
  flush()
  return out
}
const r2 = (n: number) => Math.round(n * 100) / 100

/**
 * Transcribe [start, end) of a file on this machine with Whisper. Free, private, and works offline
 * after the first run. Returns null when there is no speech.
 */
export async function transcribeLocal(file: string, start: number, end: number, opts: { language?: string; onProgress?: (stage: string, f?: number) => void } = {}): Promise<Transcript | null> {
  const w = await load(opts.onProgress)
  let language = opts.language?.split('-')[0].toLowerCase()
  const segments: TranscriptSegment[] = []
  for (let a = start; a < end; a += WINDOW) {
    const len = Math.min(WINDOW, end - a)
    const audio = await audioWindow(file, a, len)
    if (audio.length < RATE * 0.3 || loudness(audio) < 0.003) continue // silent
    if (!language) language = await detectLanguage(w, audio)
    opts.onProgress?.('transcribing', (a - start) / (end - start))
    const r = await w.asr(audio, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5, language, task: 'transcribe' })
    segments.push(...groupWords((r.chunks ?? []) as Word[], a))
  }
  if (!segments.length) return null
  return { language: language ?? 'en', segments }
}
