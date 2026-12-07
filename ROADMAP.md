# Glance roadmap: from website to working product

Today Glance is a website and docs that describe a planned product. These ten milestones take it to a live,
paid product that does what the docs say. Each one ends with something that works and can be tested.

Milestones 1–4 make a real, free, open-source tool people can use on their own machine.
Milestones 5–8 make the hosted service with accounts and billing. Milestones 9–10 make it safe to launch.

| # | Milestone | Ships | Depends on |
|---|-----------|-------|-----------|
| 1 | Video engine | `glance watch <url>` prints a real watch object | – |
| 2 | Understanding | Transcript, on-screen text, summary, `ask` | 1 |
| 3 | Local MCP server | `npx glance-mcp` works in Claude Code, Claude Desktop and Cursor | 2 |
| 4 | Memory | `remember`, `recall`, `forget` across sessions | 3 |
| 5 | Hosted API | REST `v1` per the docs, with a job queue and storage | 2 |
| 6 | Accounts, keys, hosted MCP | Sign-up, dashboard, API keys, hosted MCP with OAuth | 5 |
| 7 | Billing and limits | Plans, metered minutes, rate limits, spending caps | 6 |
| 8 | Datasets, webhooks, SDKs | Dataset build/export, webhooks, TS and Python SDKs | 5 |
| 9 | Production hardening | Monitoring, security, abuse controls, retention, legal | 5–8 |
| 10 | Launch | Real docs, real pricing, domain, status page, public launch | all |

---

## 1. Video engine

Turn a link or a file into frames and metadata.

- [x] `packages/core` in TypeScript (Node 22)
- [x] Resolve a link: platform, kind, title, author, duration (yt-dlp metadata)
- [x] Download public videos with yt-dlp; accept local files; enforce a length limit
- [x] Keyframes at scene changes with ffmpeg (scene score, de-duplication, `max`, `width`)
- [x] `start` / `end` to watch part of a video
- [x] Error codes from the docs: `invalid_url`, `unsupported_source`, `private_video`, `video_too_long`
- [x] CLI: `glance watch <url> --json`
- [x] Tests against a few fixture videos (no network in tests)

**Done when** `glance watch` on a real public Short returns keyframe images and correct metadata.

**Status: done.** 19 tests pass in CI. Verified on a live TikTok and on direct video files. From a cloud
server, YouTube, Instagram and Vimeo refuse downloads (`source_blocked` / `private_video`); this needs
checking from a home connection, and solving for the hosted service in milestone 9. Also added:
`source_blocked` error code, `glance doctor`, motion-blur and black-frame filtering.

## 2. Understanding

What was said, what was shown, and what it means.

- [x] Transcription: Whisper running locally (transformers.js), free; captions used when the video has them
- [x] Timed segments, language detection, speaker labels where available; use creator captions when present
- [x] On-screen text from keyframes (local Tesseract OCR; merge repeats; `kind`: caption, slide, scene, ui)
- [x] Summary: extractive and free; the calling agent writes the real summary (no model call, no cost)
- [x] `ask`: finds matching speech and on-screen text with timestamps, plus frames at those moments; the agent answers
- [x] `frames`: exact times or ranges
- [ ] Cache results by URL + options so re-watching is instant (moved to milestone 4, with memory)

**Done when** `glance ask <watch> "…"` answers correctly with timestamps on a test set of 20 videos.

**Status: built; evaluation set pending.** Decision: Glance is free and runs locally, with no paid APIs.
29 tests pass, including the full local pipeline on a generated video with speech and captions. Verified on
a real TikTok (music only: correctly reports no speech). Still to do: a 20-video evaluation set from a home
connection (YouTube, Instagram, TikTok), and a real-world check of the captions path, which this cloud
server can't reach. Speaker labels are not provided (no free, light speaker separation yet).

## 3. Local MCP server

- [ ] `packages/mcp`: stdio server using the official MCP SDK
- [ ] Tools `watch`, `ask`, `frames` with text + image content and structured content
- [ ] Progress notifications for long videos; `--tools` to limit tools
- [ ] `glance init`, `glance doctor`, `glance mcp --http --port 7420` (127.0.0.1 only)
- [ ] Tested in Claude Code, Claude Desktop and Cursor
- [ ] Published to npm as `glance-mcp` (name to be confirmed)

**Done when** a new user can follow the Quickstart docs and their agent watches a Reel.

## 4. Memory

- [ ] SQLite store at `~/.glance/` with vector search (sqlite-vec) + keyword search
- [ ] `remember`, `recall` (filters: since, platform, tags), `forget`
- [ ] Auto / ask / off modes; namespaces
- [ ] Deleting an item deletes its frames and transcript

**Done when** an agent recalls "the pancake Reel from yesterday" in a new session.

## 5. Hosted API

Vercel hosts the website; video processing needs long-running workers, so the API runs elsewhere.

- [ ] API service (`/v1`) matching the REST docs: watch, watches, ask, frames, uploads (multipart + large upload)
- [ ] Job queue and workers with ffmpeg and yt-dlp (container on Fly.io, Railway or similar)
- [ ] Postgres for records, object storage (S3 or R2) for frames, signed URLs that expire
- [ ] Sync up to 60 s, then async; `Prefer: respond-async`; idempotency keys; pagination
- [ ] Request ids on every response; error bodies per the Errors page
- [ ] Staging and production environments; CI deploys

**Done when** the curl examples in the docs work against the staging API.

## 6. Accounts, API keys and hosted MCP

- [ ] Sign-up and sign-in; workspaces
- [ ] Dashboard: create, scope and revoke keys (`gl_live_`, `gl_test_`, stored hashed), usage
- [ ] Test keys return sample results and are never billed
- [ ] Hosted MCP over Streamable HTTP at `/mcp`, with OAuth for Claude Desktop and ChatGPT connectors
- [ ] Memory per workspace and per namespace in Postgres + pgvector

**Done when** a user signs up, creates a key, and connects Claude Desktop with no local install.

## 7. Billing and limits

- [ ] Stripe: Free, Pro and Scale plans; metered minutes; invoices
- [ ] Usage metering to the second; failed watches not billed; 24-hour re-watch cache not billed
- [ ] Rate limits and quotas with `RateLimit-*` headers; `rate_limited`, `quota_exceeded`
- [ ] Spending caps; usage emails at 80% and 100%

**Done when** a Pro test subscription is billed correctly for a month of simulated usage.

## 8. Datasets, webhooks and SDKs

- [ ] Dataset build jobs: find spans, cut clips, label, caption, confidence
- [ ] Export: JSONL, WebDataset, Hugging Face, COCO; train/val/test splits
- [ ] Webhooks: `watch.completed`, `watch.failed`, `dataset.ready`; signed; retries for 24 hours
- [ ] SDKs: `@glance-video/sdk` (npm) and `glance-video` (PyPI) with retries and `jobs.wait`

**Done when** the SDK examples in the docs run unchanged.

## 9. Production hardening

- [ ] Error tracking, logs, metrics, alerts; uptime checks
- [ ] Security review: auth, key handling, SSRF protection on URL fetches, upload scanning, dependency audit
- [ ] Abuse controls: per-key limits, blocked sources, content policy
- [ ] Retention and deletion jobs (zero-retention mode, workspace deletion within 30 days, backups)
- [ ] Load test: target concurrency per plan; worker autoscaling
- [ ] Legal: terms of service, privacy policy, source policy, DPA for Scale
- [ ] **Platform terms:** decide how Glance gets video from each platform (official APIs, user uploads,
      partnerships) with legal advice before charging money

**Done when** a security checklist and a load test pass, and legal documents are published.

## 10. Launch

- [ ] Final name and domain (check trademark and npm/PyPI names)
- [ ] Docs updated to match the real product; remove "preview" and "sample" labels where they no longer apply
- [ ] Real pricing on the website; real limits on the Limits page; real changelog
- [ ] Status page; support email; onboarding emails
- [ ] Private beta with 20–50 users, fix what they hit, then public launch

**Done when** strangers sign up, pay, and their agents watch videos without help.

---

## Decisions needed

| When | Decision |
|------|----------|
| Before 1 | Monorepo layout (proposed: website stays at the root, product in `packages/`) |
| ~~Before 2~~ | ~~Transcription~~: decided, free local Whisper + captions |
| ~~Before 2~~ | ~~Model provider~~: decided, none; the calling agent is the model |
| Before 5 | Hosting for the API and workers; storage provider |
| Before 7 | Final prices and limits |
| Before 10 | Name, domain, and the platform-terms approach (see milestone 9) |
