#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { doctor } from './doctor.js'
import { GlanceError } from './errors.js'
import { ask } from './ask.js'
import { frames } from './frames.js'
import { loadWatch } from './store.js'
import { digest } from './understand.js'
import { watch } from './watch.js'

const HELP = `glance: let AI agents watch videos

Usage
  glance watch <link-or-file> [options]   Watch a video: key frames, transcript, text on screen
  glance ask <watch-id> "<question>"       Find the moments that answer a question
  glance frames <watch-id> --at 3,12.5     Save frames at given times (or --from/--to/--every)
  glance doctor                            Check that ffmpeg and yt-dlp are installed

Everything runs on this computer and is free. The first watch downloads a speech model (~80 MB).

Options for watch
  --keyframes <n>   How many frames, 0–24 (default 6)
  --width <px>      Frame width, 256–1920 (default 768)
  --start <s>       Watch from this second
  --end <s>         Stop at this second
  --language <code> Speech language, if detection gets it wrong (e.g. es)
  --no-transcript   Skip speech
  --no-text         Skip reading text on screen
  --json            Print the full result as JSON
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
      language: { type: 'string' }, 'no-transcript': { type: 'boolean' }, 'no-text': { type: 'boolean' },
      at: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, every: { type: 'string' }, frames: { type: 'string' },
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
      language: values.language, transcript: !values['no-transcript'], onScreenText: !values['no-text'],
      onProgress: values.quiet ? undefined : (stage, f) => {
        if (tty) process.stderr.write(`\r\x1b[2K${stage}${f !== undefined && f < 1 ? ` ${Math.round(f * 100)}%` : ''}`)
        else if (stage !== lastStage) process.stderr.write(`${stage}\n`)
        lastStage = stage
      },
    })
    if (tty) process.stderr.write('\r\x1b[2K')
    if (values.json) { console.log(JSON.stringify(w, null, 2)); return }
    console.log(digest(w))
    console.log('\nFrames:')
    for (const k of w.keyframes) console.log(`  ${k.timecode.padStart(7)}  ${k.image_path}`)
    console.log(`\nSaved to ${w.dir}`)
    return
  }

  if (cmd === 'ask') {
    const question = positionals.slice(2).join(' ')
    if (!arg || !question) throw new GlanceError('invalid_request', 'Usage: glance ask <watch-id> "<question>"')
    const r = await ask(loadWatch(arg), question, { frames: num(values.frames, 'frames') })
    if (values.json) { console.log(JSON.stringify(r, null, 2)); return }
    console.log(r.note)
    for (const m of r.matches) console.log(`  ${m.timecode.padStart(7)}  [${m.source}] ${m.text}`)
    if (r.frames.length) console.log('\nFrames:')
    for (const f of r.frames) console.log(`  ${f.timecode.padStart(7)}  ${f.image_path}`)
    return
  }

  if (cmd === 'frames') {
    if (!arg) throw new GlanceError('invalid_request', 'Usage: glance frames <watch-id> --at 3,12.5')
    const at = values.at?.split(',').map(x => num(x.trim(), 'at')!)
    const out = await frames(loadWatch(arg), { at, from: num(values.from, 'from'), to: num(values.to, 'to'), every: num(values.every, 'every'), width: num(values.width, 'width') })
    if (values.json) { console.log(JSON.stringify(out, null, 2)); return }
    for (const f of out) console.log(`  ${f.timecode.padStart(7)}  ${f.image_path}`)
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
