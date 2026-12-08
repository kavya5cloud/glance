# How Glance works

Glance lets an AI agent "watch" a video from a link. This page explains the pieces, how a video flows
through them, and what is built versus planned. For the plan, see [ROADMAP.md](ROADMAP.md).

## The one idea

An AI agent (Claude, ChatGPT, Cursor…) can read text and look at images, but it can't open a video link.
Glance turns a video into **images and text**: the key moments as pictures, what is said, and what is
written on screen. The agent reads that and does the thinking.

So Glance never needs its own AI model, and that is why it can be **free**: the agent that calls Glance
is already the model.

```mermaid
flowchart LR
  U[You paste a link<br>in Claude / Cursor] --> A[AI agent]
  A -- "watch(link)" --> G[Glance]
  G -- "frames + transcript<br>+ on-screen text" --> A
  A --> R[Agent answers you]
```

## The four parts

| Part | Folder | What it is | Status |
|---|---|---|---|
| Website and docs | `src/`, `index.html`, `docs/` | The marketing site and the docs. React + Vite, hosted on Vercel. Shows what Glance does; does no video work. | Built |
| Video engine | `packages/core/` | The code that actually watches a video. A library plus the `glance` command. | Built (milestones 1–2) |
| MCP server | `packages/mcp/` (planned) | A thin wrapper that lets agents call the engine as tools: `watch`, `ask`, `frames`. | Next (milestone 3) |
| Hosted service | planned | The same engine on servers, with accounts, keys and billing. | Later (milestones 5–8) |

The website and the engine are separate. The website is only a description; the engine is the product.

## What happens when Glance watches a video

`watch()` in `packages/core/src/watch.ts` runs these steps on **your own computer**:

```mermaid
flowchart TD
  IN[Link or file] --> S1[1. Work out what it is<br>source.ts]
  S1 --> S2[2. Look up details<br>probe.ts · yt-dlp]
  S2 --> S3[3. Download the video<br>download.ts · yt-dlp, max 720p]
  S3 --> S4[4. Pick the key moments<br>keyframes.ts · ffmpeg]
  S4 --> S5{Has captions?}
  S5 -- yes --> S6a[5a. Use the captions<br>captions.ts]
  S5 -- no --> S6b[5b. Speech to text<br>whisper.ts · Whisper model]
  S6a --> S7[6. Read text on screen<br>ocr.ts · Tesseract]
  S6b --> S7
  S7 --> S8[7. Short summary<br>understand.ts]
  S8 --> OUT[Watch result<br>saved as watch.json + frames]
```

1. **Work out what it is** (`source.ts`). From the link alone: which site (YouTube, Instagram, TikTok…),
   what kind (Short, Reel, video), the video id. Tracking junk like `?si=` is removed. No internet needed.
2. **Look up details** (`probe.ts`). Runs **yt-dlp**, a free open-source tool that knows how to read
   video sites, to get the title, author, length, captions and language. If the site refuses, the error
   is turned into a clear code like `private_video` or `source_blocked`.
3. **Download** (`download.ts`). yt-dlp downloads the video at 720p at most (enough to see and hear,
   much faster than full quality). With `start`/`end`, only that part is downloaded.
4. **Pick the key moments** (`keyframes.ts`). **ffmpeg** (the standard free video tool) shrinks the
   video to tiny 32×32 grey thumbnails, up to 4 a second. Glance compares each one with the one before:
   a big change means a new scene. It takes one frame per scene, from the middle of the scene, skipping
   black, blurry and duplicate frames, then saves those moments as full-size JPEGs.
5. **What is said.** If the video has captions (written by the creator, or the site's automatic ones),
   Glance uses them: instant and exact (`captions.ts`). If not, it runs **Whisper**, a free speech
   recognition model, on your computer (`whisper.ts`). It first asks Whisper which language is spoken,
   then gets every word with its time, and groups words into sentences.
6. **What is written on screen** (`ocr.ts`). **Tesseract**, free text recognition, reads each key
   frame three ways (as-is, higher contrast, and bright-text-only for white captions), keeps confident
   readings, joins pieces of the same line, and drops duplicates. Each line is labelled caption, slide,
   scene or app interface.
7. **Summary** (`understand.ts`). Built from the video's own words: the post caption, the opening
   speech and the main on-screen text. No AI writes it; the agent writes the real summary.

The result is a **watch object** (`types.ts`): details, frames, transcript, on-screen text and summary,
saved in `~/.glance/watches/<id>/`.

## Asking a question

`ask()` in `ask.ts` does **not** call an AI. It finds the evidence and hands it to the agent:

```mermaid
flowchart LR
  Q["'How much oat flour?'"] --> F[Find matching lines<br>search.ts · word ranking]
  F --> M[Best moments<br>with timestamps]
  M --> P[Frames at those moments<br>frames.ts]
  P --> A[Agent reads the lines,<br>looks at the frames, answers]
```

- Words in the question are matched against the transcript, on-screen text and post caption
  (`search.ts`, a standard ranking method called BM25).
- If the question names a time ("what happens at 0:14"), it looks at that time instead.
- If no words match ("what colour is the car?"), it returns an overview and frames, because the answer
  may only be visible.
- It attaches frames from those moments, so the agent can look for itself.

## What is stored on your computer

```
~/.glance/
  models/                   downloaded once, then works offline
    onnx-community/…        Whisper speech model (~80 MB)
    tesseract/              text recognition data (~10 MB)
  watches/
    wt_9Ee21awIvmNO/        one folder per watch
      watch.json            the result
      frames/               key moments as JPEGs
      source.mp4            the downloaded video, kept 24 h for ask/frames, then deleted
```

## The free tools underneath

| Tool | Does | Runs |
|---|---|---|
| yt-dlp | Reads video sites, downloads videos and captions | Program on your computer |
| ffmpeg / ffprobe | Reads and cuts video, makes images, extracts audio | Program on your computer |
| Whisper (via transformers.js) | Speech to text, language detection | Inside Node, on your CPU |
| Tesseract (tesseract.js) | Text in images | Inside Node, on your CPU |

`glance doctor` checks that yt-dlp and ffmpeg are installed. Whisper and Tesseract install with npm.

## Where it runs, and why that matters

Right now everything runs **on the user's computer**. That is free for us (no servers) and private
for them (videos never leave their machine).

It also matters for **which sites work**. YouTube, Instagram and Vimeo refuse downloads from cloud
servers (we saw "confirm you're not a bot" and login walls from our test server), but usually allow a
normal home connection. TikTok and direct video links work from both. Downloading from these sites
is also against their terms of service; that must be settled before charging money (milestone 9).

## Milestones 3–8 (planned)

```mermaid
flowchart LR
  subgraph Local [Free, on the user's computer]
    MCP[MCP server<br>milestone 3] --> CORE[Video engine<br>packages/core]
    CORE --> MEM[(Memory<br>SQLite, milestone 4)]
  end
  subgraph Hosted [Paid service, milestones 5–8]
    API[REST API + hosted MCP] --> Q[Job queue]
    Q --> W[Workers running<br>the same engine]
    W --> DB[(Postgres)]
    W --> ST[(File storage)]
  end
  AG[Claude / Cursor / ChatGPT] --> MCP
  AG -.-> API
```

- **Milestone 3, MCP server.** MCP is the standard way agents use tools. The server will expose `watch`,
  `ask` and `frames`, call the engine, and send results back as text plus images. Users add it with one
  command, for example `claude mcp add glance -- npx glance-mcp`.
- **Milestone 4, memory.** A small database on the user's computer so the agent can recall
  "the pancake Reel from yesterday".
- **Milestones 5–8, hosted.** The same engine on servers, for people who don't want to install
  anything, with accounts, keys, billing, datasets and webhooks. Video work needs long-running
  servers, so this can't run on Vercel; Vercel keeps hosting only the website.

## Map of the engine's files

| File | Job |
|---|---|
| `watch.ts` | Runs the whole pipeline above |
| `source.ts` | Recognises links and files |
| `probe.ts` | Video details via yt-dlp/ffprobe; turns site errors into Glance error codes |
| `download.ts` | Downloads via yt-dlp |
| `keyframes.ts` | Scene detection and picking frames |
| `captions.ts` | Picks, downloads and cleans caption files |
| `whisper.ts` | Local speech to text and language detection |
| `ocr.ts` | Local on-screen text reading |
| `understand.ts` | Summary and the digest text an agent reads |
| `search.ts` | Word ranking for `ask` |
| `ask.ts` | Finds the evidence for a question |
| `frames.ts` | Frames at any time, later |
| `store.ts`, `paths.ts` | Where things are saved; loading watches; deleting old downloads |
| `errors.ts` | Error codes, each with advice an agent can act on |
| `exec.ts` | Runs yt-dlp and ffmpeg safely (no shell, with time limits) |
| `cli.ts` | The `glance` command |
| `doctor.ts` | Checks the required programs |

Tests are in `packages/core/test/`. They make their own videos with ffmpeg (and speech with
espeak-ng), so they need no internet except the one-time model download. GitHub runs them on every push.
