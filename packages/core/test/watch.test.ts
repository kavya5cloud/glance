import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { watch } from '../src/watch.js'
import { GlanceError } from '../src/errors.js'
import { audioFile, scenesVideo } from './fixtures.js'

const dataDir = mkdtempSync(join(tmpdir(), 'glance-data-'))

test('watches a local video and finds a frame in each scene', async () => {
  const w = await watch(scenesVideo(), { keyframes: 4, width: 256, dataDir })
  assert.equal(w.status, 'completed')
  assert.equal(w.source.platform, 'upload')
  assert.ok(Math.abs(w.source.duration_s - 12.5) < 0.2, `duration ${w.source.duration_s}`)
  assert.equal(w.keyframes.length, 4)
  const scenes = [[0.5, 3.5], [3.5, 6.5], [6.5, 9.5], [9.5, 12.5]]
  w.keyframes.forEach((k, i) => {
    assert.ok(k.t > scenes[i][0] && k.t < scenes[i][1], `frame ${i} at ${k.t} should be in scene ${scenes[i]}`)
    assert.ok(existsSync(k.image_path))
    assert.equal(k.width, 256)
    assert.equal(k.height, 456)
  })
  assert.ok(w.keyframes.slice(1).every(k => k.scene_score > 0.3), 'later frames start new scenes')
  assert.equal(w.audio.present, true)
  assert.ok(Math.abs(w.usage.minutes - 12.5 / 60) < 0.01)
  assert.deepEqual(JSON.parse(readFileSync(join(w.dir, 'watch.json'), 'utf8')).id, w.id)
})

test('watches only part of a video with start and end', async () => {
  const w = await watch(scenesVideo(), { keyframes: 6, width: 256, start: 4, end: 9, dataDir })
  assert.ok(w.keyframes.length >= 1)
  assert.ok(w.keyframes.every(k => k.t >= 4 && k.t <= 9), JSON.stringify(w.keyframes.map(k => k.t)))
  assert.deepEqual(w.span, { start: 4, end: 9 })
  assert.ok(Math.abs(w.usage.minutes - 5 / 60) < 0.01)
})

test('an audio file gives no keyframes', async () => {
  const w = await watch(audioFile(), { dataDir })
  assert.equal(w.keyframes.length, 0)
  assert.equal(w.audio.present, true)
})

test('keyframes: 0 skips frames', async () => {
  const w = await watch(scenesVideo(), { keyframes: 0, dataDir })
  assert.equal(w.keyframes.length, 0)
})

test('enforces the length limit', async () => {
  await assert.rejects(watch(scenesVideo(), { maxDurationS: 5, dataDir }), (e: GlanceError) => e.code === 'video_too_long')
  const w = await watch(scenesVideo(), { maxDurationS: 5, start: 1, end: 5, keyframes: 1, width: 256, dataDir })
  assert.equal(w.keyframes.length, 1)
})

test('rejects bad options and missing files', async () => {
  const code = (p: Promise<unknown>) => p.then(() => null, (e: GlanceError) => [e.code, e.param])
  assert.deepEqual(await code(watch(scenesVideo(), { keyframes: 30, dataDir })), ['invalid_request', 'keyframes'])
  assert.deepEqual(await code(watch(scenesVideo(), { width: 100, dataDir })), ['invalid_request', 'width'])
  assert.deepEqual(await code(watch(scenesVideo(), { start: 5, end: 2, dataDir })), ['invalid_request', 'end'])
  assert.deepEqual(await code(watch(scenesVideo(), { start: 20, dataDir })), ['invalid_request', 'start'])
  assert.deepEqual(await code(watch('/nope/missing.mp4', { dataDir })), ['not_found', 'url'])
})

test('a file that is not a video is rejected', async () => {
  await assert.rejects(watch(join(import.meta.dirname, 'watch.test.js'), { dataDir }), (e: GlanceError) => e.code === 'invalid_request')
})
