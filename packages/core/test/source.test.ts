import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveTarget } from '../src/source.js'
import { ytdlpError } from '../src/probe.js'
import { timecode } from '../src/keyframes.js'
import { GlanceError } from '../src/errors.js'

const cases: [string, string, string, string | null][] = [
  ['https://www.youtube.com/shorts/abc123XYZ_-?feature=share', 'youtube', 'short', 'abc123XYZ_-'],
  ['https://youtube.com/watch?v=dQw4w9WgXcQ&si=tracking', 'youtube', 'video', 'dQw4w9WgXcQ'],
  ['https://youtu.be/dQw4w9WgXcQ?si=x', 'youtube', 'video', 'dQw4w9WgXcQ'],
  ['https://m.youtube.com/live/AbC', 'youtube', 'live_replay', 'AbC'],
  ['https://www.instagram.com/reel/C9pK2xYz/?igsh=abc', 'instagram', 'reel', 'C9pK2xYz'],
  ['https://www.instagram.com/p/C9pK2xYz/', 'instagram', 'video', 'C9pK2xYz'],
  ['https://www.tiktok.com/@someone/video/7234567890123456789?is_from_webapp=1', 'tiktok', 'short', '7234567890123456789'],
  ['https://x.com/someone/status/1790000000000000000', 'x', 'video', '1790000000000000000'],
  ['https://twitter.com/someone/status/17900', 'x', 'video', '17900'],
  ['https://vimeo.com/76979871', 'vimeo', 'video', '76979871'],
  ['https://example.com/media/clip.mp4', 'web', 'file', null],
  ['https://example.com/blog/post', 'web', 'video', null],
  ['youtube.com/shorts/abc', 'youtube', 'short', 'abc'],
]

test('detects platform, kind and id from links', () => {
  for (const [url, platform, kind, id] of cases) {
    const t = resolveTarget(url)
    assert.equal(t.type, 'url', url)
    if (t.type !== 'url') continue
    assert.deepEqual([t.platform, t.kind, t.id], [platform, kind, id], url)
  }
})

test('removes tracking parameters but keeps the video id', () => {
  const t = resolveTarget('https://youtube.com/watch?v=dQw4w9WgXcQ&si=abc&utm_source=x#t=3')
  assert.equal(t.type === 'url' && t.url, 'https://youtube.com/watch?v=dQw4w9WgXcQ')
})

test('rejects bad input with clear codes', () => {
  const code = (f: () => unknown) => { try { f(); return null } catch (e) { return (e as GlanceError).code } }
  assert.equal(code(() => resolveTarget('')), 'invalid_url')
  assert.equal(code(() => resolveTarget('ftp://example.com/a.mp4')), 'invalid_url')
  assert.equal(code(() => resolveTarget('javascript:alert(1)')), 'not_found')
  assert.equal(code(() => resolveTarget('/no/such/file.mp4')), 'not_found')
})

test('maps yt-dlp errors to Glance error codes', () => {
  const c = (s: string) => ytdlpError(s, 'u').code
  assert.equal(c('ERROR: [youtube] x: Sign in to confirm you’re not a bot.'), 'source_blocked')
  assert.equal(c('ERROR: [youtube] x: Private video. Sign in if you\'ve been granted access'), 'private_video')
  assert.equal(c('ERROR: [Instagram] x: Instagram sent an empty media response.'), 'private_video')
  assert.equal(c('ERROR: [youtube] x: Video unavailable. This video has been removed by the uploader'), 'private_video')
  assert.equal(c('ERROR: Unsupported URL: https://example.com'), 'unsupported_source')
  assert.equal(c('ERROR: [x] HTTP Error 429: Too Many Requests'), 'rate_limited')
  assert.equal(c('ERROR: something odd'), 'processing_failed')
  assert.equal(c('ERROR: unable to download video data: HTTP Error 403: Forbidden'), 'source_blocked')
  assert.match(ytdlpError('ERROR: unable to download video data: HTTP Error 403: Forbidden', 'u').message, /refused/)
  // "age" inside other words must not read as age-restricted
  assert.equal(c('ERROR: [generic] Unable to extract page message'), 'processing_failed')
  assert.match(ytdlpError('ERROR: [youtube] x: Sign in to confirm your age. This video may be inappropriate for some users.', 'u').message, /age-restricted/)
})

test('formats timecodes', () => {
  assert.equal(timecode(0), '0:00')
  assert.equal(timecode(7.9), '0:07')
  assert.equal(timecode(65), '1:05')
  assert.equal(timecode(3725), '1:02:05')
})
