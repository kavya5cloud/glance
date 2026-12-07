import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choose, difference, type Sample } from '../src/keyframes.js'

const flat = (v: number, noise = 0) => Uint8Array.from({ length: 1024 }, (_, i) => Math.max(0, Math.min(255, v + ((i * 37) % 7 - 3) * noise + (i % 32) * 2)))
const mk = (pxs: Uint8Array[]): Sample[] => pxs.map((px, k) => {
  let s = 0, q = 0
  for (const v of px) { s += v; q += v * v }
  const m = s / px.length
  return { t: k * 0.5, px, mean: m / 255, std: Math.sqrt(q / px.length - m * m) / 255, score: k ? difference(px, pxs[k - 1]) : 1 }
})

test('difference is 0 for equal frames and large for different ones', () => {
  assert.equal(difference(flat(100), flat(100)), 0)
  assert.ok(difference(flat(30), flat(200)) > 0.5)
})

test('picks one frame per scene, in time order', () => {
  const s = mk([...Array(10).fill(flat(60)), ...Array(10).fill(flat(140)), ...Array(10).fill(flat(210, 4))])
  const p = choose(s, 3)
  assert.equal(p.length, 3)
  assert.ok(p[0].i < 10 && p[1].i >= 10 && p[1].i < 20 && p[2].i >= 20)
})

test('never picks black frames when there is something else', () => {
  const s = mk([...Array(6).fill(flat(0)), ...Array(10).fill(flat(120))])
  const p = choose(s, 2)
  assert.ok(p.every(x => s[x.i].mean > 0.06))
})

test('does not return near-duplicates to reach the count', () => {
  const s = mk(Array(20).fill(flat(120)))
  assert.equal(choose(s, 6).length, 1)
})

test('respects max and handles empty input', () => {
  assert.deepEqual(choose([], 5), [])
  const s = mk([...Array(5).fill(flat(40)), ...Array(5).fill(flat(120)), ...Array(5).fill(flat(200))])
  assert.equal(choose(s, 0).length, 0)
  assert.equal(choose(s, 2).length, 2)
})

test('spreads frames out in time when motion looks like many quick cuts', () => {
  // alternate between two looks every sample: every sample looks like a cut
  const s = mk(Array.from({ length: 40 }, (_, k) => flat(k % 2 ? 60 : 180)))
  const p = choose(s, 4)
  for (let k = 1; k < p.length; k++) assert.ok(p[k].i - p[k - 1].i >= 4, JSON.stringify(p))
})

test('first keyframe scores 1, later ones score their change from the previous', () => {
  const s = mk([...Array(10).fill(flat(60)), ...Array(10).fill(flat(200))])
  const p = choose(s, 2)
  assert.equal(p[0].score, 1)
  assert.ok(p[1].score > 0.3)
})
