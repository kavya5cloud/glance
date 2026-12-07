import type { DocPage } from '../types'
import { C, Callout, Code, DocLink, Endpoint, H2, H3, Params, Table, Tabs } from '../ui'

const G = 'REST API' as const
const B = 'https://api.glance.video/v1'

const Overview = () => (
  <>
    <p>The REST API does everything the MCP tools do, for your own code: backends, pipelines and agents built without MCP. It is JSON over HTTPS.</p>
    <Code lang="text" title="Base URL" code={B} />
    <H2>Authentication</H2>
    <p>Send your key as a bearer token. Test keys (<C>gl_test_</C>) return realistic sample results and are never billed.</p>
    <Code code={`curl ${B}/watches/wt_8KfQ2a \\
  -H "Authorization: Bearer $GLANCE_API_KEY"`} />
    <H2>Requests and responses</H2>
    <ul>
      <li>Send JSON bodies with <C>Content-Type: application/json</C>.</li>
      <li>Every object has an <C>id</C> with a prefix (<C>wt_</C>, <C>mem_</C>, <C>ds_</C>, <C>job_</C>, <C>file_</C>) and an <C>object</C> field naming its type.</li>
      <li>Times in videos are seconds as numbers. Dates are ISO 8601 strings in UTC.</li>
      <li>Every response has a <C>Glance-Request-Id</C> header. Include it when you contact support.</li>
    </ul>
    <H2>Synchronous or async</H2>
    <p><C>POST /watch</C> waits up to 60 seconds. If the video finishes in time you get the watch object with status <C>completed</C>; if not, you get status <C>processing</C> and either poll <C>GET /watches/{'{id}'}</C> or receive a <DocLink to="webhooks">webhook</DocLink>. Send <C>Prefer: respond-async</C> to always get an immediate response.</p>
    <H2>Pagination</H2>
    <p>List endpoints take <C>limit</C> (1–100, default 20) and <C>after</C>, a cursor. Responses look like:</p>
    <Code lang="json" code={`{ "object": "list", "data": [ ... ], "has_more": true, "next_cursor": "c_Ajd9..." }`} />
    <H2>Idempotency</H2>
    <p>Send an <C>Idempotency-Key</C> header on POST requests. Retrying with the same key within 24 hours returns the first result instead of starting new billed work.</p>
    <H2>Versioning</H2>
    <p>The version is in the path. Within <C>v1</C>, changes are additive: new fields, new optional parameters, new event types. Code should ignore fields it doesn't know.</p>
    <H2>Endpoints</H2>
    <Table head={['Endpoint', 'Page']} rows={[
      [<C>POST /watch</C>, <DocLink to="api-watches">Watches</DocLink>],
      [<C>GET /watches/{'{id}'}</C>, <DocLink to="api-watches">Watches</DocLink>],
      [<C>GET /watches</C>, <DocLink to="api-watches">Watches</DocLink>],
      [<C>POST /ask</C>, <DocLink to="api-ask-frames">Ask & frames</DocLink>],
      [<C>GET /watches/{'{id}'}/frames</C>, <DocLink to="api-ask-frames">Ask & frames</DocLink>],
      [<C>POST /uploads</C>, <DocLink to="api-uploads">Uploads</DocLink>],
      [<C>POST /memory/recall</C>, <DocLink to="api-memory">Memory</DocLink>],
      [<C>POST /memory</C>, <DocLink to="api-memory">Memory</DocLink>],
      [<C>DELETE /memory/{'{id}'}</C>, <DocLink to="api-memory">Memory</DocLink>],
      [<C>POST /datasets</C>, <DocLink to="api-datasets">Datasets</DocLink>],
      [<C>GET /datasets</C>, <DocLink to="api-datasets">Datasets</DocLink>],
      [<C>POST /datasets/{'{id}'}/export</C>, <DocLink to="api-datasets">Datasets</DocLink>],
      [<C>GET /jobs/{'{id}'}</C>, <DocLink to="api-datasets">Datasets</DocLink>],
    ]} />
  </>
)

const Watches = () => (
  <>
    <Endpoint method="POST" path="/watch">Watch a video by link or upload.</Endpoint>
    <Params title="Body" rows={[
      ['url', 'string', 'url or upload_id', 'Link to the video or its page.'],
      ['upload_id', 'string', 'url or upload_id', 'A file_ id from POST /uploads.'],
      ['focus', 'string', false, 'What to pay attention to.'],
      ['start', 'number', '0', 'Start second.'],
      ['end', 'number', 'end', 'End second.'],
      ['keyframes', 'object', '{"max": 6}', <>Frame options: <C>max</C> (0–24), <C>width</C> (256–1920).</>],
      ['transcript', 'boolean', 'true', 'Include the timed transcript.'],
      ['on_screen_text', 'boolean', 'true', 'Include text read from frames.'],
      ['language', 'string', 'auto', 'Speech language hint (ISO 639-1).'],
      ['remember', 'boolean', 'workspace default', 'Save to memory.'],
      ['tags', 'string[]', false, 'Tags for memory and filtering.'],
      ['webhook_url', 'string', false, 'Override the workspace webhook for this watch.'],
      ['metadata', 'object', false, 'Up to 20 string keys you want returned with the watch.'],
    ]} />
    <Tabs items={[
      { label: 'curl', code: `curl ${B}/watch \\
  -H "Authorization: Bearer $GLANCE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://youtube.com/shorts/xK2...",
    "focus": "the trick and how to land it",
    "keyframes": { "max": 6 }
  }'` },
      { label: 'TypeScript', code: `const w = await glance.watch({
  url: 'https://youtube.com/shorts/xK2...',
  focus: 'the trick and how to land it',
  keyframes: { max: 6 },
})` },
      { label: 'Python', code: `w = glance.watch(
    url="https://youtube.com/shorts/xK2...",
    focus="the trick and how to land it",
    keyframes={"max": 6},
)` },
    ]} />
    <H3>Response</H3>
    <Code lang="json" code={`{
  "id": "wt_8KfQ2a",
  "object": "watch",
  "status": "completed",
  "source": {
    "url": "https://youtube.com/shorts/xK2...",
    "platform": "youtube",
    "kind": "short",
    "title": "Ollie in 30 seconds",
    "author": "@sample.skate",
    "published_at": "2026-11-02T14:10:00Z",
    "duration_s": 31.4
  },
  "summary": "Shows a beginner ollie in three steps ...",
  "keyframes": [
    { "index": 0, "t": 2.1, "timecode": "0:02", "image_url": "https://files.glance.video/...", "width": 768, "height": 1365, "scene_score": 0.71 }
  ],
  "transcript": { "language": "en", "segments": [ { "start": 0.4, "end": 2.9, "text": "Okay, back foot on the tail.", "speaker": "S1" } ] },
  "on_screen_text": [ { "t": 6.8, "text": "SNAP", "kind": "caption" } ],
  "audio": { "music": true, "speech": true },
  "memory_id": "mem_Q81z",
  "usage": { "minutes": 0.52 },
  "created_at": "2026-12-07T10:22:41Z"
}`} />
    <p>Every field is described on <DocLink to="watch-object">The watch object</DocLink>.</p>
    <Endpoint method="GET" path="/watches/{id}">Get a watch. Use it to poll a watch with status processing.</Endpoint>
    <p>Status is one of <C>queued</C>, <C>processing</C>, <C>completed</C> or <C>failed</C>. A failed watch has an <C>error</C> object with a <C>code</C> from <DocLink to="errors">Errors</DocLink>. Failed watches are not billed.</p>
    <Endpoint method="GET" path="/watches">List watches, newest first.</Endpoint>
    <Params title="Query" rows={[
      ['platform', 'string', false, 'Filter by platform.'],
      ['status', 'string', false, 'Filter by status.'],
      ['tag', 'string', false, 'Filter by tag.'],
      ['limit, after', '', false, 'Pagination.'],
    ]} />
  </>
)

const AskFrames = () => (
  <>
    <Endpoint method="POST" path="/ask">Answer a question about a watched video.</Endpoint>
    <Params title="Body" rows={[
      ['watch_id', 'string', true, 'The watch.'],
      ['question', 'string', true, 'The question.'],
      ['frames', 'boolean', 'true', 'Return the frames the answer uses.'],
    ]} />
    <Code lang="json" title="Response" code={`{
  "object": "answer",
  "watch_id": "wt_8KfQ2a",
  "answer": "The back foot snaps the tail down at 0:07 while the front foot slides up.",
  "citations": [ { "t": 7.0, "timecode": "0:07", "source": "transcript" }, { "t": 7.2, "timecode": "0:07", "source": "frame" } ],
  "frames": [ { "t": 7.2, "image_url": "https://files.glance.video/...", "width": 768, "height": 1365 } ]
}`} />
    <Endpoint method="GET" path="/watches/{id}/frames">Get frames at given times or over a range.</Endpoint>
    <Params title="Query" rows={[
      ['at', 'string', 'or from/to', 'Comma-separated seconds: at=3.5,12,30'],
      ['from, to', 'number', 'or at', 'A range in seconds.'],
      ['every', 'number', '1', 'Seconds between frames in a range.'],
      ['width', 'number', '768', '256–1920.'],
      ['format', 'string', '"jpeg"', 'jpeg, png or webp.'],
    ]} />
    <Code code={`curl "${B}/watches/wt_8KfQ2a/frames?from=5&to=9&every=0.5" \\
  -H "Authorization: Bearer $GLANCE_API_KEY"`} />
    <p>Frame URLs are signed and last 1 hour. Download them if you need them longer.</p>
  </>
)

const Uploads = () => (
  <>
    <p>Upload a file when the video isn't public online: screen recordings, phone videos, private meetings. Then watch it with its <C>upload_id</C>.</p>
    <Endpoint method="POST" path="/uploads">Create an upload.</Endpoint>
    <p>For files up to 100 MB, send the file as multipart form data:</p>
    <Code code={`curl ${B}/uploads \\
  -H "Authorization: Bearer $GLANCE_API_KEY" \\
  -F file=@demo.mp4`} />
    <Code lang="json" title="Response" code={`{ "id": "file_2Wq7", "object": "upload", "filename": "demo.mp4", "bytes": 48213992, "status": "ready", "expires_at": "2026-12-14T10:22:41Z" }`} />
    <H2>Large files</H2>
    <p>For files up to 5 GB, create the upload with JSON and send the bytes to the returned URL:</p>
    <Code code={`# 1. create
curl ${B}/uploads -H "Authorization: Bearer $GLANCE_API_KEY" \\
  -H "Content-Type: application/json" -d '{"filename":"talk.mp4","bytes":2147483648}'
# → { "id": "file_9Lp", "upload_url": "https://uploads.glance.video/...", "status": "pending" }

# 2. send the file
curl -X PUT --upload-file talk.mp4 "<upload_url>"

# 3. watch it
curl ${B}/watch -H "Authorization: Bearer $GLANCE_API_KEY" \\
  -H "Content-Type: application/json" -d '{"upload_id":"file_9Lp"}'`} />
    <H2>Formats</H2>
    <p>MP4, MOV, WebM, MKV and AVI, with most common codecs. Audio-only files (MP3, M4A, WAV) work too and return a transcript without frames.</p>
    <Callout kind="note"><p>Uploads are deleted after 7 days, or right after watching if your workspace has zero retention. The watch results follow your retention setting.</p></Callout>
  </>
)

const MemoryApi = () => (
  <>
    <Endpoint method="POST" path="/memory/recall">Search memory.</Endpoint>
    <Params title="Body" rows={[
      ['query', 'string', true, 'What to look for.'],
      ['limit', 'number', '5', '1–25.'],
      ['since', 'string', false, 'ISO date or relative ("7d").'],
      ['platform', 'string', false, 'Source filter.'],
      ['tags', 'string[]', false, 'Must have all tags.'],
      ['namespace', 'string', '"default"', 'Separate memory per end user; see Memory.'],
    ]} />
    <Code lang="json" title="Response" code={`{
  "object": "list",
  "data": [
    { "id": "mem_Q81z", "object": "memory", "kind": "watch", "watch_id": "wt_3mPa91", "score": 0.89,
      "title": "Ollie in 30 seconds", "snippet": "Back foot snaps the tail at 0:07 ...", "tags": ["skate"], "created_at": "2026-12-05T18:03:11Z" }
  ]
}`} />
    <Endpoint method="POST" path="/memory">Save a note or a watch.</Endpoint>
    <Params title="Body" rows={[
      ['text', 'string', 'or watch_id', 'A note, up to 4,000 characters.'],
      ['watch_id', 'string', 'or text', 'A watch to save.'],
      ['tags', 'string[]', false, 'Up to 10.'],
      ['namespace', 'string', '"default"', 'Memory namespace.'],
    ]} />
    <Endpoint method="DELETE" path="/memory/{id}">Delete a memory item and, for watches, its frames and transcript.</Endpoint>
    <p>Returns <C>{'{ "id": "mem_Q81z", "object": "memory", "deleted": true }'}</C>.</p>
    <p>To delete everything in a namespace, send <C>DELETE /memory?namespace=user_123</C>. This runs as a job and returns a <C>job_</C> id.</p>
  </>
)

const DatasetsApi = () => (
  <>
    <Endpoint method="POST" path="/datasets">Start building a dataset.</Endpoint>
    <Params title="Body" rows={[
      ['name', 'string', true, 'Dataset name.'],
      ['sources', 'string[]', true, 'Watch ids, upload ids or links (up to 1,000).'],
      ['instructions', 'string', true, 'What to cut and how to label it.'],
      ['clip_length', 'number', '6', 'Seconds, 1–60.'],
      ['labels', 'string[]', false, 'Fixed label set.'],
      ['fps', 'number', '2', 'Stored frames per second.'],
      ['captions', 'boolean', 'true', 'Write a caption for each clip.'],
    ]} />
    <Code lang="json" title="Response" code={`{ "id": "ds_5Tn", "object": "dataset", "name": "dough-hands", "status": "building", "job_id": "job_Kx2", "clips": 0 }`} />
    <Endpoint method="GET" path="/jobs/{id}">Check a job.</Endpoint>
    <Code lang="json" code={`{ "id": "job_Kx2", "object": "job", "type": "dataset_build", "status": "running", "progress": 0.42, "result": null }`} />
    <p>When the job finishes you also get a <C>dataset.ready</C> <DocLink to="webhooks">webhook</DocLink>.</p>
    <Endpoint method="GET" path="/datasets">List datasets.</Endpoint>
    <Endpoint method="POST" path="/datasets/{id}/export">Export a dataset.</Endpoint>
    <Params title="Body" rows={[
      ['format', 'string', '"jsonl"', 'jsonl, webdataset, hf or coco.'],
      ['split', 'object', false, 'e.g. {"train": 0.8, "val": 0.1, "test": 0.1}'],
      ['include', 'string[]', '["frames","captions","transcript"]', 'Which parts to include.'],
    ]} />
    <Code lang="json" title="Response" code={`{ "object": "export", "dataset_id": "ds_5Tn", "format": "jsonl", "download_url": "https://files.glance.video/...", "expires_at": "2026-12-08T10:22:41Z", "bytes": 81233920 }`} />
  </>
)

const Webhooks = () => (
  <>
    <p>Webhooks tell your server when long work finishes, so you don't have to poll. Set a workspace webhook URL in the dashboard, or pass <C>webhook_url</C> on a single watch.</p>
    <H2>Events</H2>
    <Table head={['Event', 'Sent when', 'data']} rows={[
      [<C>watch.completed</C>, 'A watch finishes.', 'The watch object'],
      [<C>watch.failed</C>, 'A watch fails.', 'The watch object with error'],
      [<C>dataset.ready</C>, 'A dataset build finishes.', 'The dataset object'],
    ]} />
    <Code lang="json" title="Payload" code={`{
  "id": "evt_1Hq",
  "type": "watch.completed",
  "created_at": "2026-12-07T10:23:05Z",
  "data": { "id": "wt_8KfQ2a", "object": "watch", "status": "completed", "...": "..." }
}`} />
    <H2>Verify the signature</H2>
    <p>Each request has a <C>Glance-Signature</C> header like <C>t=1765102985,v1=5f2c…</C>. <C>v1</C> is an HMAC-SHA256 of <C>{'`${t}.${rawBody}`'}</C> using your webhook secret. Reject requests older than 5 minutes.</p>
    <Tabs items={[
      { label: 'TypeScript', code: `import crypto from 'node:crypto'

export function verify(rawBody: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')))
  const t = Number(parts.t)
  if (Math.abs(Date.now() / 1000 - t) > 300) return false
  const expected = crypto.createHmac('sha256', secret).update(\`\${t}.\${rawBody}\`).digest('hex')
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1 ?? ''))
}` },
      { label: 'Python', code: `import hmac, hashlib, time

def verify(raw_body: bytes, header: str, secret: str) -> bool:
    parts = dict(p.split("=", 1) for p in header.split(","))
    t = int(parts["t"])
    if abs(time.time() - t) > 300:
        return False
    expected = hmac.new(secret.encode(), f"{t}.".encode() + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, parts.get("v1", ""))` },
    ]} />
    <Callout kind="warn"><p>Verify against the raw request body, before any JSON parsing. Re-serialised JSON won't match.</p></Callout>
    <H2>Retries</H2>
    <p>Respond with any 2xx status within 10 seconds. Otherwise Glance retries with backoff for 24 hours (about 15 attempts). Events can arrive more than once or out of order: use the event <C>id</C> to skip duplicates.</p>
  </>
)

export const API: DocPage[] = [
  { slug: 'rest-api', title: 'API overview', group: G, summary: 'Base URL, authentication, async behaviour, pagination, idempotency and versioning.', keywords: 'rest http json api base url', Body: Overview },
  { slug: 'api-watches', title: 'Watches', group: G, summary: 'POST /watch, GET /watches/{id} and GET /watches.', keywords: 'watch endpoint post get', Body: Watches },
  { slug: 'api-ask-frames', title: 'Ask & frames', group: G, summary: 'Ask questions about a watch and fetch frames.', keywords: 'ask frames endpoint', Body: AskFrames },
  { slug: 'api-uploads', title: 'Uploads', group: G, summary: 'Upload files up to 5 GB and watch them.', keywords: 'upload file mp4 multipart', Body: Uploads },
  { slug: 'api-memory', title: 'Memory', group: G, summary: 'Recall, save and delete memory items.', keywords: 'memory recall delete namespace', Body: MemoryApi },
  { slug: 'api-datasets', title: 'Datasets & jobs', group: G, summary: 'Build, list and export datasets, and check jobs.', keywords: 'dataset export job', Body: DatasetsApi },
  { slug: 'webhooks', title: 'Webhooks', group: G, summary: 'Events, payloads, signature checks and retries.', keywords: 'webhook signature hmac events', Body: Webhooks },
]
