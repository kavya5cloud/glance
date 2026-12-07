# @glance/core

The video engine behind Glance. It turns a video link or a local file into what an AI agent needs to
understand it: the key moments as images, a timed transcript, and the text shown on screen.

**Free and private.** Everything runs on your computer. No account, no API key, no per-minute cost.
The agent that calls Glance (Claude, ChatGPT, Cursor…) is already a language model, so Glance doesn't
call one: it hands over frames and words, and the agent does the thinking.

| Part | How (all local) |
|---|---|
| Key moments | ffmpeg scene detection |
| Transcript | The video's own captions when it has them; otherwise Whisper (`whisper-base`, ~80 MB, downloaded once) |
| Language | Detected by Whisper (or the site), 99 languages |
| On-screen text | Tesseract OCR on the key moments |
| Summary | Extractive: post caption, opening speech, main on-screen text. The agent writes the real summary |
| `ask` | Finds the matching speech and on-screen text with timestamps, plus frames at those moments |

Milestones 1 and 2 of the [roadmap](../../ROADMAP.md).

## Requirements

- Node.js 20 or later
- [ffmpeg](https://ffmpeg.org) (includes ffprobe)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp), for links. Keep it updated: sites change often.

Run `glance doctor` to check. The speech model (~80 MB) and text data (~10 MB) download on first use into
`~/.glance/models`; after that everything works offline (except fetching links).

Speed on a laptop CPU: a 1-minute Reel takes about 10–20 seconds; speech recognition runs at roughly
5–8× real time. Set `GLANCE_WHISPER_MODEL=onnx-community/whisper-tiny_timestamped` for faster, rougher
transcripts, or `onnx-community/whisper-small_timestamped` for better ones.

## Command line

```bash
npm run build -w @glance/core
node packages/core/dist/cli.js watch "https://www.tiktok.com/@someone/video/123" --keyframes 6
node packages/core/dist/cli.js watch ./talk.mp4 --start 600 --end 900 --json
node packages/core/dist/cli.js ask wt_9Ee21awIvmNO "how much oat flour?"
node packages/core/dist/cli.js frames wt_9Ee21awIvmNO --from 5 --to 8 --every 0.5
```

| Option | Default | |
|---|---|---|
| `--keyframes <n>` | 6 | How many frames, 0–24 |
| `--width <px>` | 768 | Frame width, 256–1920 |
| `--start <s>`, `--end <s>` | whole video | Watch part of a video; only that part is downloaded |
| `--language <code>` | detected | Speech language, if detection is wrong |
| `--no-transcript`, `--no-text` | | Skip speech or on-screen text |
| `--json` | | Print the full watch object |

Results are saved in `~/.glance/watches/<id>/` (`watch.json` and `frames/`). Set `GLANCE_HOME` to use another folder.
Downloaded videos are kept for 24 hours so `ask` and `frames` can look again, then deleted; results stay.

## Library

```ts
import { watch, ask, digest, GlanceError } from '@glance/core'

try {
  const w = await watch('https://www.tiktok.com/@someone/video/123', { keyframes: 8 })
  console.log(digest(w)) // the text an agent reads first
  const a = await ask(w, 'how long does each side cook?')
  for (const m of a.matches) console.log(m.timecode, m.source, m.text)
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

Tests generate their own videos with ffmpeg (and speech with espeak-ng), so they need no network apart
from the one-time model download.
