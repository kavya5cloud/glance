import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { ask } from '../src/ask.js'
import { frames } from '../src/frames.js'
import { loadWatch } from '../src/store.js'
import { digest } from '../src/understand.js'
import { watch } from '../src/watch.js'
import { speechReel } from './fixtures.js'
import { similarity } from '../src/ocr.js'

// Runs the real local models (downloads ~90 MB on the first run). Skips without espeak-ng.
const reel = speechReel()
const dataDir = mkdtempSync(join(tmpdir(), 'glance-data-'))

test('hears speech, reads captions, and answers from the right moments', { skip: !reel && 'espeak-ng not installed', timeout: 600_000 }, async () => {
  const w = await watch(reel!, { keyframes: 4, width: 512, dataDir })
  assert.equal(w.transcript_source, 'whisper')
  assert.equal(w.transcript?.language, 'en')
  const said = w.transcript!.segments.map(s => s.text).join(' ').toLowerCase()
  for (const word of ['banana', 'fork', 'oat flour', 'pancakes', 'medium heat']) assert.ok(said.includes(word), `heard "${word}" in: ${said}`)
  assert.ok(w.transcript!.segments.every(s => s.end > s.start && s.start >= 0 && s.end <= 12.5))
  assert.equal(w.audio.speech, true)

  const screen = w.on_screen_text.map(t => t.text.toLowerCase())
  // OCR spelling varies a little with fonts ("tbsp" can read as "thsp"): each caption must be read nearly exactly.
  for (const want of ['3-ingredient pancakes', '4 tbsp oat flour'])
    assert.ok(screen.some(t => similarity(t, want) >= 0.85), `"${want}" not read; read: ${screen}`)
  assert.ok(w.on_screen_text.every(t => t.kind === 'caption'))
  assert.match(w.summary ?? '', /banana/i)
  assert.match(digest(w), /Transcript \(en, from speech recognition\)/)

  const a = await ask(loadWatch(w.id, dataDir), 'How much oat flour?')
  assert.ok(a.matches.length >= 1)
  assert.ok(a.matches.some(m => /oat fl/i.test(m.text)))
  assert.ok(a.frames.length >= 1)

  const at = await ask(w, 'What happens at 0:01?')
  assert.ok(at.frames.some(f => Math.abs(f.t - 1) < 0.01), JSON.stringify(at.frames))
  assert.ok(at.matches[0].t <= 2)

  const f = await frames(w, { from: 2, to: 4, every: 1, width: 256 })
  assert.deepEqual(f.map(x => x.t), [2, 3, 4])
})

test('skips words when asked', { skip: !reel && 'espeak-ng not installed' }, async () => {
  const w = await watch(reel!, { keyframes: 2, transcript: false, onScreenText: false, dataDir })
  assert.equal(w.transcript, null)
  assert.deepEqual(w.on_screen_text, [])
})
