import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { GlanceError } from './errors.js'
import { bin, run } from './exec.js'
import { ytdlpError } from './probe.js'

/**
 * Download a public video into dir, at most 720p (enough for frames and speech, much faster than full quality).
 * With start/end, only that part is downloaded.
 */
export async function download(url: string, dir: string, opts: { start?: number; end?: number; onProgress?: (f: number) => void } = {}): Promise<string> {
  const args = [
    '--no-playlist', '--no-warnings', '--newline', '--socket-timeout', '20', '--retries', '3',
    '-f', 'bv*[height<=720]+ba/b[height<=720]/bv*+ba/b',
    '--merge-output-format', 'mp4',
    '-o', join(dir, 'source.%(ext)s'),
  ]
  if (opts.start !== undefined || opts.end !== undefined)
    args.push('--download-sections', `*${opts.start ?? 0}-${opts.end ?? 'inf'}`, '--force-keyframes-at-cuts')
  args.push(url)
  const r = await run(bin.ytdlp, args, {
    timeoutMs: 30 * 60_000,
    onStdout: line => {
      const m = line.match(/\[download\]\s+([\d.]+)%/)
      if (m) opts.onProgress?.(Number(m[1]) / 100)
    },
  })
  if (r.code !== 0) throw ytdlpError(r.stderr + r.stdout.toString(), url)
  const f = readdirSync(dir).find(n => n.startsWith('source.') && !n.endsWith('.part') && !n.includes('.f'))
  if (!f) throw new GlanceError('processing_failed', 'The download finished but no video file was saved.')
  opts.onProgress?.(1)
  return join(dir, f)
}
