import type { DocPage } from '../types'
import { C, Callout, Code, DocLink, H2, H3, Params, Table } from '../ui'

const G = 'MCP tools' as const

const Overview = () => (
  <>
    <p>The Glance MCP server exposes nine tools. Your agent decides when to call them, usually when a message contains a video link or refers to something it watched before.</p>
    <Table head={['Tool', 'What it does', 'Changes data', 'Billed']} rows={[
      [<DocLink to="tool-watch"><C>watch</C></DocLink>, 'Watch a link or upload: summary, keyframes, transcript, on-screen text.', 'Adds to memory (if on)', 'Per minute of video'],
      [<DocLink to="tool-ask"><C>ask</C></DocLink>, 'Answer a question about a watched video, with timestamps.', 'No', 'Included'],
      [<DocLink to="tool-frames"><C>frames</C></DocLink>, 'Fetch frames at given times or over a range.', 'No', 'Included'],
      [<DocLink to="tool-memory"><C>remember</C></DocLink>, 'Save a note or a watch to memory.', 'Yes', 'Included'],
      [<DocLink to="tool-memory"><C>recall</C></DocLink>, 'Search past watches and notes.', 'No', 'Included'],
      [<DocLink to="tool-memory"><C>forget</C></DocLink>, 'Delete a memory item.', 'Yes (deletes)', 'Included'],
      [<DocLink to="tool-datasets"><C>dataset_build</C></DocLink>, 'Turn watches into a labelled clip dataset.', 'Yes', 'Per minute processed'],
      [<DocLink to="tool-datasets"><C>dataset_list</C></DocLink>, 'List your datasets.', 'No', 'Included'],
      [<DocLink to="tool-datasets"><C>dataset_export</C></DocLink>, 'Export a dataset as JSONL, WebDataset, Hugging Face or COCO.', 'No', 'Included'],
    ]} />
    <H2>How results come back</H2>
    <p>Every tool returns two things: a short text block written for the model to read, and structured content with the full object. Keyframes are returned as image content, so models that can see images look at the actual frames rather than a description of them.</p>
    <H2>Scopes</H2>
    <p>Each tool needs a scope on the key or OAuth grant. A key without the scope still lists the tool, but calls return <C>insufficient_scope</C>.</p>
    <Table head={['Scope', 'Tools']} rows={[
      [<C>watch</C>, 'watch, ask, frames'],
      [<C>memory:read</C>, 'recall'],
      [<C>memory:write</C>, 'remember, forget'],
      [<C>datasets:read</C>, 'dataset_list, dataset_export'],
      [<C>datasets:write</C>, 'dataset_build'],
    ]} />
    <H2>Turning tools off</H2>
    <p>Start the server with <C>--tools</C> to expose only some tools, for example a read-only setup for a shared agent:</p>
    <Code code={`npx glance-mcp@latest --tools watch,ask,frames,recall`} />
    <Callout kind="tip"><p>Fewer tools means a shorter tool list in the model's context and fewer wrong choices. Keep dataset tools off unless the agent needs them.</p></Callout>
  </>
)

const Watch = () => (
  <>
    <p><C>watch</C> is the main tool. Give it a link to a Reel, Short, TikTok, YouTube video or any page with a video, and it returns what is in it: a summary, the key frames as images, a timed transcript and text read off the screen.</p>
    <Params rows={[
      ['url', 'string', 'url or upload_id', 'Link to the video or the page that contains it. Tracking parameters are ignored.'],
      ['upload_id', 'string', 'url or upload_id', <>A <C>file_</C> id from <DocLink to="api-uploads">uploads</DocLink>, for videos that aren't online.</>],
      ['focus', 'string', false, 'What you care about, in plain words. Steers the summary and which frames are picked. Example: "the ingredients and amounts".'],
      ['start', 'number', '0', 'Watch from this second.'],
      ['end', 'number', 'end of video', 'Stop at this second. Use with start to watch one part of a long video.'],
      ['keyframes', 'number', '6', 'How many frames to return as images, 0–24.'],
      ['transcript', 'boolean', 'true', 'Include the timed transcript.'],
      ['on_screen_text', 'boolean', 'true', 'Include text read from the frames: captions, signs, slides.'],
      ['language', 'string', 'auto', 'Language hint for speech, as an ISO 639-1 code.'],
      ['remember', 'boolean', 'workspace default', 'Save this watch to memory so it can be recalled later.'],
    ]} />
    <H2>Example call</H2>
    <Code lang="json" title="tool call" code={`{
  "name": "watch",
  "arguments": {
    "url": "https://www.instagram.com/reel/C9pK2...",
    "focus": "each step of the recipe",
    "keyframes": 8
  }
}`} />
    <H2>What the model sees</H2>
    <Code lang="text" title="text content" code={`Watched: "3-ingredient fluffy pancakes" by @sample.kitchen (0:41, Instagram Reel)

Summary: Whisks 2 eggs and 1 mashed banana, folds in 4 tbsp oat flour,
cooks small rounds on medium heat about 90 s per side.

Steps:
  0:03  mash banana with fork
  0:09  whisk in eggs
  0:15  fold in oat flour (on-screen: "4 tbsp")
  0:24  pour 3 small rounds, medium heat
  0:31  flip when bubbles form
Keyframes: 8 attached. Transcript: 14 segments. Memory: mem_7Qd...`} />
    <p>Then 8 images follow, and the structured content holds the full <DocLink to="watch-object">watch object</DocLink>.</p>
    <H2>Long videos</H2>
    <p>Videos up to 10 minutes return in one call. Longer ones (up to the <DocLink to="limits">plan limit</DocLink>) report progress while they run; clients that support MCP progress notifications show it. If the client times out first, the tool returns the watch id with status <C>processing</C> and the model can call <C>ask</C> on it a little later.</p>
    <Callout kind="tip"><p>For a 2-hour talk, ask for the part you need: <C>start: 1800, end: 2400</C> costs ten minutes instead of 120.</p></Callout>
    <H2>Errors</H2>
    <Table head={['Code', 'When', 'What the agent should do']} rows={[
      [<C>invalid_url</C>, 'Not a link, or nothing that looks like a video on the page.', 'Ask the user for the direct video link.'],
      [<C>unsupported_source</C>, 'A site Glance cannot read.', <>Ask the user to upload the file; see <DocLink to="sources">sources</DocLink>.</>],
      [<C>private_video</C>, 'The video needs a login, or is private or deleted.', 'Ask for a public link or an upload.'],
      [<C>source_blocked</C>, 'The site refused to serve the video to Glance.', 'Ask the user for the file, or try again later.'],
      [<C>video_too_long</C>, 'Over the plan limit.', 'Retry with start and end.'],
    ]} />
  </>
)

const Ask = () => (
  <>
    <p><C>ask</C> answers a question about a video that has already been watched, without paying to watch it again. Answers cite timestamps, and can include the frames they are based on.</p>
    <Params rows={[
      ['watch_id', 'string', true, <>The <C>wt_</C> id from a watch, or from <C>recall</C>.</>],
      ['question', 'string', true, 'The question, in plain words.'],
      ['frames', 'boolean', 'true', 'Attach the frames the answer relies on (up to 4).'],
    ]} />
    <Code lang="json" title="tool call" code={`{ "name": "ask", "arguments": { "watch_id": "wt_8KfQ2a", "question": "What brand is the pan?" } }`} />
    <Code lang="text" title="result" code={`The pan has no visible brand. At 0:24 the underside is shown briefly and
is unmarked; no brand is mentioned in the audio. (frame at 0:24 attached)`} />
    <H3>How it works</H3>
    <p>Glance looks up the transcript, on-screen text and frames around the most relevant moments, and samples extra frames there if needed. Answers say so when the video doesn't show something, rather than guessing.</p>
    <Callout kind="note"><p>Watches expire with your <DocLink to="privacy-security">retention setting</DocLink>. Asking about an expired watch returns <C>not_found</C>; watch the link again.</p></Callout>
  </>
)

const Frames = () => (
  <>
    <p><C>frames</C> returns still images from a watched video. Use it when the model needs to look closely at a moment, count things, or read small text.</p>
    <Params rows={[
      ['watch_id', 'string', true, 'The watch to take frames from.'],
      ['at', 'number[]', 'or from/to', 'Exact times in seconds, up to 24. Example: [3.5, 12, 30].'],
      ['from', 'number', 'or at', 'Start of a range in seconds.'],
      ['to', 'number', 'or at', 'End of a range in seconds.'],
      ['every', 'number', '1', 'Seconds between frames in a range.'],
      ['width', 'number', '768', 'Frame width in pixels, 256–1920. Height keeps the aspect ratio.'],
    ]} />
    <Code lang="json" title="tool call" code={`{ "name": "frames", "arguments": { "watch_id": "wt_8KfQ2a", "from": 28, "to": 33, "every": 0.5 } }`} />
    <p>At most 24 frames are returned per call. A range that would produce more is spread evenly over the range, and the result says which times were used.</p>
    <Callout kind="tip"><p>Images cost the model context. Ask for smaller widths when the model only needs the layout, and larger ones to read text.</p></Callout>
  </>
)

const Memory = () => (
  <>
    <p>The memory tools let an agent remember what it watched across conversations. See <DocLink to="memory">Memory</DocLink> for how it is stored and searched.</p>
    <H2>recall</H2>
    <p>Search past watches and notes. Searches meaning, not only words, across summaries, transcripts and on-screen text.</p>
    <Params rows={[
      ['query', 'string', true, 'What to look for. Example: "the skateboarding short about ollies".'],
      ['limit', 'number', '5', 'Results to return, 1–25.'],
      ['since', 'string', false, 'Only items after this date (ISO 8601) or a relative value like "7d".'],
      ['platform', 'string', false, 'Filter by source: youtube, instagram, tiktok, x, vimeo, upload, web.'],
      ['tags', 'string[]', false, 'Only items with all of these tags.'],
    ]} />
    <Code lang="text" title="result" code={`1. "Ollie in 30 seconds" — YouTube Short, watched 2 days ago (score 0.89)
   Back foot snaps the tail at 0:07; front foot slides up to the nose.
   watch_id wt_3mPa91 · memory mem_Q81z
2. ...`} />
    <H2>remember</H2>
    <p>Save a note, or save a watch that wasn't saved automatically.</p>
    <Params rows={[
      ['text', 'string', 'or watch_id', 'A note to save, up to 4,000 characters.'],
      ['watch_id', 'string', 'or text', 'A watch to save.'],
      ['tags', 'string[]', false, 'Up to 10 tags.'],
    ]} />
    <H2>forget</H2>
    <p>Delete a memory item. For a watch, this also deletes its frames and transcript.</p>
    <Params rows={[['memory_id', 'string', true, <>The <C>mem_</C> id to delete.</>]]} />
    <Callout kind="warn"><p>Deletion can't be undone. Most clients ask before running <C>forget</C>; keep it that way.</p></Callout>
  </>
)

const Datasets = () => (
  <>
    <p>The dataset tools turn watched videos into training or evaluation data: clips with labels, captions, frames and transcripts. See <DocLink to="datasets">Datasets</DocLink> for the format.</p>
    <H2>dataset_build</H2>
    <Params rows={[
      ['name', 'string', true, 'A name for the dataset.'],
      ['sources', 'string[]', true, 'Watch ids, upload ids or links. Links are watched first.'],
      ['instructions', 'string', true, 'What to cut and how to label it, in plain words. Example: "every close-up of hands kneading dough; label the technique".'],
      ['clip_length', 'number', '6', 'Target clip length in seconds, 1–60.'],
      ['labels', 'string[]', false, 'A fixed label set. Without it, labels are free text.'],
      ['fps', 'number', '2', 'Frames per second stored per clip.'],
    ]} />
    <p>Building runs as a job. The tool returns the dataset id and job id straight away; call <C>dataset_list</C> to see progress.</p>
    <H2>dataset_list</H2>
    <p>Lists datasets with status, clip counts and label counts. No parameters except an optional <C>limit</C>.</p>
    <H2>dataset_export</H2>
    <Params rows={[
      ['dataset_id', 'string', true, <>The <C>ds_</C> id.</>],
      ['format', 'string', '"jsonl"', 'jsonl, webdataset, hf (Hugging Face) or coco.'],
      ['split', 'object', false, 'Train/val/test fractions, e.g. {"train": 0.8, "val": 0.1, "test": 0.1}.'],
    ]} />
    <p>Returns a download URL that lasts 24 hours.</p>
    <Callout kind="note"><p>Only build datasets from videos you have the rights to use for that purpose. See <DocLink to="privacy-security">Privacy & security</DocLink>.</p></Callout>
  </>
)

export const TOOLS: DocPage[] = [
  { slug: 'tools-overview', title: 'Tools overview', group: G, summary: 'The nine tools, the scopes they need, and how results reach the model.', keywords: 'mcp tools list scopes', Body: Overview },
  { slug: 'tool-watch', title: 'watch', group: G, summary: 'Watch a link or upload and get a summary, keyframes, transcript and on-screen text.', keywords: 'watch video link reel short tiktok', Body: Watch },
  { slug: 'tool-ask', title: 'ask', group: G, summary: 'Ask follow-up questions about a watched video without watching it again.', keywords: 'question follow up', Body: Ask },
  { slug: 'tool-frames', title: 'frames', group: G, summary: 'Fetch frames at exact times or over a range.', keywords: 'frames images screenshot', Body: Frames },
  { slug: 'tool-memory', title: 'recall, remember, forget', group: G, summary: 'Search, save and delete what your agent has watched.', keywords: 'memory recall remember forget search', Body: Memory },
  { slug: 'tool-datasets', title: 'Dataset tools', group: G, summary: 'Build, list and export labelled clip datasets.', keywords: 'dataset build export training', Body: Datasets },
]
