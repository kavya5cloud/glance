import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCaptions, pickCaptions } from '../src/captions.js'
import { groupWords } from '../src/whisper.js'
import { bm25, timesIn, tokens } from '../src/search.js'
import { joinSameLine, kindOf, type Line } from '../src/ocr.js'
import { frameTimes } from '../src/frames.js'
import { extractiveSummary } from '../src/understand.js'

test('parses WebVTT, strips tags and merges rolling captions', () => {
  const vtt = `WEBVTT

00:00:00.000 --> 00:00:02.000
<c>one ripe banana</c>

00:00:02.000 --> 00:00:04.000
one ripe banana
<00:00:02.500><c>with a fork.</c>

00:00:04.000 --> 00:00:05.000
with a fork.

00:00:05.500 --> 00:00:07.000
[Music]

00:00:07.000 --> 00:00:09.000
Whisk in &amp; fold.`
  const s = parseCaptions(vtt)
  assert.deepEqual(s.map(x => x.text), ['one ripe banana with a fork.', 'Whisk in & fold.'])
  assert.equal(s[0].start, 0)
  assert.equal(s[0].end, 5)
})

test('parses SRT', () => {
  const s = parseCaptions('1\n00:00:01,000 --> 00:00:02,500\nHello there.\n\n2\n00:00:03,000 --> 00:00:04,000\nSecond line.')
  assert.deepEqual(s.map(x => [x.start, x.text]), [[1, 'Hello there.'], [3, 'Second line.']])
})

test('prefers creator captions, then automatic captions in the original language only', () => {
  const v = (u: string) => [{ url: u, ext: 'vtt' }]
  assert.equal(pickCaptions({ en: v('c-en') }, { 'en-orig': v('a') }, 'en')?.url, 'c-en')
  assert.equal(pickCaptions({ fr: v('c-fr'), en: v('c-en') }, undefined, 'fr-FR')?.url, 'c-fr')
  assert.equal(pickCaptions(undefined, { 'es-orig': v('orig'), en: v('translated') }, null)?.url, 'orig')
  const auto = pickCaptions(undefined, { es: v('es'), en: v('translated') }, 'es')
  assert.deepEqual([auto?.url, auto?.auto, auto?.lang], ['es', true, 'es'])
  assert.equal(pickCaptions(undefined, { en: v('translated'), de: v('x') }, null), null)
  assert.equal(pickCaptions({ live_chat: [{ url: 'x', ext: 'json' }] }, undefined, null), null)
})

test('groups words into sentences at full stops and pauses, and drops phantom lines', () => {
  const w = (text: string, a: number, b: number) => ({ text, timestamp: [a, b] as [number, number] })
  const g = groupWords([w(' Mash', 0, .3), w(' it.', .3, .6), w(' Now', .7, 1), w(' whisk', 1, 1.4), w(' eggs.', 1.4, 2), w(' Then', 4, 4.3), w(' cook.', 4.3, 4.8)], 10)
  assert.deepEqual(g.map(x => [x.start, x.text]), [[10, 'Mash it. Now whisk eggs.'], [14, 'Then cook.']])
  assert.deepEqual(groupWords([w(' Thank you.', 0, 1)]), [])
})

test('search: stems words, ranks matches, reads times from questions', () => {
  assert.deepEqual(tokens('How many pancakes were cooked?'), ['many', 'pancake', 'cook'])
  const s = bm25('oat flour amount', ['Mash a banana.', 'Fold in four tablespoons of oat flour.', 'Flip it.'])
  assert.ok(s[1] > 0 && s[0] === 0 && s[2] === 0)
  assert.deepEqual(timesIn('what happens at 1:05 and around 14 seconds, or 2 min'), [65, 14, 120])
})

test('labels on-screen text by position and content', () => {
  const box = (y0: number, y1: number) => ({ x0: 0, x1: 100, y0, y1 })
  const f = { width: 720, height: 1280 }
  assert.equal(kindOf({ text: '4 tbsp oat flour', conf: 90, box: box(960, 1020) }, f, 1), 'caption')
  assert.equal(kindOf({ text: 'OPEN 7AM', conf: 90, box: box(600, 640) }, f, 1), 'scene')
  assert.equal(kindOf({ text: '@sample.kitchen', conf: 90, box: box(1100, 1140) }, f, 1), 'ui')
  assert.equal(kindOf({ text: 'Revenue grew', conf: 90, box: box(600, 640) }, f, 5), 'slide')
})

test('frame times: exact, ranges, and capped at 24', () => {
  const w = { span: { start: 0, end: 60 }, source: { duration_s: 60 } } as any
  assert.deepEqual(frameTimes(w, { at: [1, 2] }), [1, 2])
  assert.deepEqual(frameTimes(w, { from: 10, to: 12, every: 0.5 }), [10, 10.5, 11, 11.5, 12])
  const many = frameTimes(w, { from: 0, to: 60, every: 0.1 })
  assert.equal(many.length, 24)
  assert.throws(() => frameTimes(w, { at: [70] }), /outside/)
  assert.throws(() => frameTimes(w, {}), /Give at/)
})

test('extractive summary uses caption, speech and screen text', () => {
  const s = extractiveSummary({
    source: { description: 'Best pancakes ever #food #fyp', title: 'x' } as any,
    transcript: { language: 'en', segments: [{ start: 0, end: 2, text: 'Mash a banana.', speaker: null }] },
    on_screen_text: [{ t: 1, text: '4 tbsp oat flour', kind: 'caption' }, { t: 1, text: '@me', kind: 'ui' }],
    keyframes: [],
  })
  assert.match(s, /Post caption: “Best pancakes ever”/)
  assert.match(s, /Speech opens: “Mash a banana.”/)
  assert.match(s, /“4 tbsp oat flour”/)
  assert.doesNotMatch(s, /@me/)
})

test('joins caption pieces that sit on the same line', () => {
  const L = (text: string, x0: number, x1: number, y0 = 950): Line => ({ text, conf: 90, box: { x0, x1, y0, y1: y0 + 60 } })
  const lines = [L('4 thsp oat f', 120, 520), L('lour', 530, 640), L('pancakes', 700, 900), L('Second line', 120, 500, 1100)]
  joinSameLine(lines)
  assert.deepEqual(lines.map(l => l.text), ['4 thsp oat flour pancakes', 'Second line'])
})

test('overlapping readings merge into the fuller one instead of being glued together', () => {
  const L = (text: string, x0: number, x1: number, conf = 90): Line => ({ text, conf, box: { x0, x1, y0: 900, y1: 960 } })
  const lines = [L('3-ing', 100, 260, 80), L('3-ingredient pancakes', 100, 620, 88), L('redient pancakes', 250, 620, 85)]
  joinSameLine(lines)
  assert.deepEqual(lines.map(l => l.text), ['3-ingredient pancakes'])
})
