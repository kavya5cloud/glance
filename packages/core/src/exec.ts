import { spawn } from 'node:child_process'
import { GlanceError } from './errors.js'

/** The programs Glance runs. Override with GLANCE_YTDLP, GLANCE_FFMPEG and GLANCE_FFPROBE. */
export const bin = {
  get ytdlp() { return process.env.GLANCE_YTDLP || 'yt-dlp' },
  get ffmpeg() { return process.env.GLANCE_FFMPEG || 'ffmpeg' },
  get ffprobe() { return process.env.GLANCE_FFPROBE || 'ffprobe' },
}

export type RunResult = { code: number; stdout: Buffer; stderr: string }

/** Run a program without a shell. Arguments are passed as-is, so links can't inject commands. */
export function run(cmd: string, args: string[], opts: { timeoutMs?: number; onStderr?: (line: string) => void; onStdout?: (line: string) => void } = {}): Promise<RunResult> {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const out: Buffer[] = []
    let err = ''
    let timer: NodeJS.Timeout | undefined
    if (opts.timeoutMs) timer = setTimeout(() => p.kill('SIGKILL'), opts.timeoutMs)
    p.stdout.on('data', (d: Buffer) => {
      out.push(d)
      if (opts.onStdout) for (const line of d.toString().split(/[\r\n]+/)) if (line) opts.onStdout(line)
    })
    p.stderr.on('data', (d: Buffer) => {
      const s = d.toString()
      err = (err + s).slice(-20000)
      if (opts.onStderr) for (const line of s.split(/[\r\n]+/)) if (line) opts.onStderr(line)
    })
    p.on('error', e => {
      clearTimeout(timer)
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') rej(new GlanceError('missing_dependency', `${cmd} is not installed or not on PATH.`, { cause: e }))
      else rej(e)
    })
    p.on('close', code => {
      clearTimeout(timer)
      if (code === null) return rej(new GlanceError('processing_failed', `${cmd} took too long and was stopped.`))
      res({ code, stdout: Buffer.concat(out), stderr: err })
    })
  })
}
