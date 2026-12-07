#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { doctor } from './doctor.js'
import { GlanceError } from './errors.js'
import { watch } from './watch.js'

const HELP = `glance: let AI agents watch videos

Usage
  glance watch <link-or-file> [options]   Watch a video and save its key frames
  glance doctor                            Check that ffmpeg and yt-dlp are installed

Options for watch
  --keyframes <n>   How many frames, 0–24 (default 6)
  --width <px>      Frame width, 256–1920 (default 768)
  --start <s>       Watch from this second
  --end <s>         Stop at this second
  --json            Print the full watch object as JSON
  -q, --quiet       No progress messages
`

const num = (v: string | undefined, name: string) => {
  if (v === undefined) return undefined
  const n = Number(v)
  if (!Number.isFinite(n)) throw new GlanceError('invalid_request', `--${name} must be a number.`, { param: name })
  return n
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      keyframes: { type: 'string' }, width: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' },
      json: { type: 'boolean' }, quiet: { type: 'boolean', short: 'q' }, help: { type: 'boolean', short: 'h' },
    },
  })
  const [cmd, arg] = positionals
  if (values.help || !cmd) { process.stdout.write(HELP); return }

  if (cmd === 'doctor') {
    const checks = await doctor()
    for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name.padEnd(8)} ${c.detail}${c.fix ? `\n  → ${c.fix}` : ''}`)
    process.exitCode = checks.every(c => c.ok) ? 0 : 1
    return
  }

  if (cmd === 'watch') {
    if (!arg) throw new GlanceError('invalid_request', 'Give a link or a file: glance watch <link-or-file>', { param: 'url' })
    const tty = process.stderr.isTTY && !values.quiet
    let lastStage = ''
    const w = await watch(arg, {
      keyframes: num(values.keyframes, 'keyframes'), width: num(values.width, 'width'),
      start: num(values.start, 'start'), end: num(values.end, 'end'),
      onProgress: values.quiet ? undefined : (stage, f) => {
        if (tty) process.stderr.write(`\r\x1b[2K${stage}${f !== undefined && f < 1 ? ` ${Math.round(f * 100)}%` : ''}`)
        else if (stage !== lastStage) process.stderr.write(`${stage}\n`)
        lastStage = stage
      },
    })
    if (tty) process.stderr.write('\r\x1b[2K')
    if (values.json) { console.log(JSON.stringify(w, null, 2)); return }
    const s = w.source
    console.log(`${s.title ?? 'Untitled'}${s.author ? ` by ${s.author}` : ''}`)
    console.log(`${s.platform} ${s.kind} · ${Math.round(s.duration_s)} s · watch ${w.id}`)
    console.log(`\nKeyframes (${w.keyframes.length}):`)
    for (const k of w.keyframes) console.log(`  ${k.timecode.padStart(7)}  scene ${k.scene_score.toFixed(2)}  ${k.image_path}`)
    if (!w.keyframes.length) console.log('  none (audio only, or keyframes 0)')
    console.log(`\nSaved to ${w.dir}`)
    return
  }

  throw new GlanceError('invalid_request', `Unknown command "${cmd}". Run glance --help.`)
}

main().catch(e => {
  if (e instanceof GlanceError) {
    console.error(`✗ ${e.code}: ${e.message}\n  ${e.hint}`)
    process.exitCode = 2
  } else {
    console.error(e)
    process.exitCode = 1
  }
})
