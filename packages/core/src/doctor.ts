import { bin, run } from './exec.js'

export type Check = { name: string; ok: boolean; detail: string; fix?: string }

/** Check that the programs Glance needs are installed. */
export async function doctor(): Promise<Check[]> {
  const ver = async (name: string, cmd: string, args: string[], fix: string): Promise<Check> => {
    try {
      const r = await run(cmd, args, { timeoutMs: 15_000 })
      const line = (r.stdout.toString() || r.stderr).trim().split('\n')[0]
      return r.code === 0 ? { name, ok: true, detail: line } : { name, ok: false, detail: line, fix }
    } catch (e) { return { name, ok: false, detail: (e as Error).message, fix } }
  }
  const [node] = process.versions.node.split('.').map(Number)
  return [
    { name: 'Node.js', ok: node >= 20, detail: `v${process.versions.node}`, fix: node >= 20 ? undefined : 'Install Node.js 20 or later.' },
    await ver('ffmpeg', bin.ffmpeg, ['-version'], 'Install ffmpeg: brew install ffmpeg, apt install ffmpeg, or winget install ffmpeg.'),
    await ver('ffprobe', bin.ffprobe, ['-version'], 'ffprobe comes with ffmpeg.'),
    await ver('yt-dlp', bin.ytdlp, ['--version'], 'Install yt-dlp: brew install yt-dlp, pipx install yt-dlp, or winget install yt-dlp. Keep it updated; sites change often.'),
  ]
}
