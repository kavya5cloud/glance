# @glance/core

The video engine behind Glance. It turns a video link or a local file into the moments that matter,
saved as images an AI agent can look at.

Milestone 1 of the [roadmap](../../ROADMAP.md): keyframes and video details. Words (transcript,
on-screen text and a summary) come in milestone 2.

## Requirements

- Node.js 20 or later
- [ffmpeg](https://ffmpeg.org) (includes ffprobe)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp), for links. Keep it updated: sites change often.

Run `glance doctor` to check.

## Command line

```bash
npm run build -w @glance/core
node packages/core/dist/cli.js watch "https://www.tiktok.com/@someone/video/123" --keyframes 6
node packages/core/dist/cli.js watch ./talk.mp4 --start 600 --end 900 --json
```

| Option | Default | |
|---|---|---|
| `--keyframes <n>` | 6 | How many frames, 0–24 |
| `--width <px>` | 768 | Frame width, 256–1920 |
| `--start <s>`, `--end <s>` | whole video | Watch part of a video; only that part is downloaded |
| `--json` | | Print the full watch object |

Results are saved in `~/.glance/watches/<id>/` (`watch.json` and `frames/`). Set `GLANCE_HOME` to use another folder.
The downloaded video is deleted once frames are saved.

## Library

```ts
import { watch, GlanceError } from '@glance/core'

try {
  const w = await watch('https://www.tiktok.com/@someone/video/123', { keyframes: 8 })
  for (const k of w.keyframes) console.log(k.timecode, k.scene_score, k.image_path)
} catch (e) {
  if (e instanceof GlanceError) console.log(e.code, e.message, e.hint)
}
```

## How keyframes are chosen

1. Sample the watched span at up to 4 frames a second (at most about 600 samples) as 32×32 grayscale.
2. Score each sample's change from the one before (pixel and brightness-histogram difference).
   Changes above 0.3 start a new scene.
3. Take one frame per scene, biggest changes and longest scenes first. Within a scene, prefer
   clear, sharp frames near the middle; skip black, blank and motion-blurred frames.
4. If there are fewer scenes than requested, split the longest stretches. Frames must look different
   (no near-duplicates) and be spread out in time.
5. Save the chosen frames as JPEGs at full quality.

`scene_score` is 1 for the first keyframe and, for each later one, how different it looks from the keyframe before it.

## Errors

Every failure is a `GlanceError` with a `code`, a `message` and a `hint` an agent can act on:
`invalid_url`, `invalid_request`, `unsupported_source`, `private_video`, `source_blocked`,
`video_too_long`, `not_found`, `rate_limited`, `processing_failed`, `missing_dependency`.

`source_blocked` means the site refused this network. YouTube, Instagram and Vimeo block most cloud
servers; from a home connection they usually work.

## Tests

```bash
npm test -w @glance/core
```

Tests generate their own videos with ffmpeg, so they need no network.
