import type { DocPage } from '../types'
import { C, Callout, Code, DocLink, H2, H3, Table } from '../ui'

const G = 'Concepts' as const

const WatchObject = () => (
  <>
    <p>A watch is the result of Glance watching one video. The MCP <C>watch</C> tool and <C>POST /watch</C> both return it.</p>
    <Table head={['Field', 'Type', 'Description']} rows={[
      [<C>id</C>, 'string', <>Starts with <C>wt_</C>.</>],
      [<C>object</C>, 'string', <>Always <C>"watch"</C>.</>],
      [<C>status</C>, 'string', 'queued, processing, completed or failed.'],
      [<C>source.url</C>, 'string', 'The link as given, without tracking parameters.'],
      [<C>source.platform</C>, 'string', 'youtube, instagram, tiktok, x, vimeo, upload or web.'],
      [<C>source.kind</C>, 'string', 'short, reel, video, live_replay, clip or file.'],
      [<C>source.title</C>, 'string | null', 'Title or caption from the page.'],
      [<C>source.author</C>, 'string | null', 'Channel or account name.'],
      [<C>source.published_at</C>, 'string | null', 'When it was posted, if known.'],
      [<C>source.duration_s</C>, 'number', 'Length in seconds.'],
      [<C>summary</C>, 'string', 'What happens, written for a model to read. Shaped by focus.'],
      [<C>keyframes</C>, 'array', <>See <DocLink to="keyframes">Keyframes</DocLink>.</>],
      [<C>transcript</C>, 'object | null', <>See <DocLink to="transcripts">Transcripts</DocLink>.</>],
      [<C>on_screen_text</C>, 'array', <>See <DocLink to="on-screen-text">On-screen text</DocLink>.</>],
      [<C>audio</C>, 'object', <><C>speech</C> and <C>music</C> booleans, plus <C>description</C> for notable sounds.</>],
      [<C>memory_id</C>, 'string | null', 'Set when the watch was saved to memory.'],
      [<C>usage.minutes</C>, 'number', 'Billed minutes (the watched span, rounded up to the second).'],
      [<C>metadata</C>, 'object', 'What you sent, returned unchanged.'],
      [<C>error</C>, 'object | null', <>On failure: <C>code</C> and <C>message</C>.</>],
      [<C>created_at</C>, 'string', 'When the watch was created.'],
    ]} />
    <Callout kind="tip"><p>When you pass a watch to a model yourself, the summary plus the keyframe images is usually enough. Add the transcript when the question is about what was said.</p></Callout>
  </>
)

const Keyframes = () => (
  <>
    <p>Keyframes are the few frames that best show what happens in a video. Glance picks them so a model can see the video without looking at every frame.</p>
    <H2>How they are picked</H2>
    <ol>
      <li>The video is sampled at up to 4 frames per second.</li>
      <li>Each frame gets a <C>scene_score</C>: how much it differs from what came before.</li>
      <li>Frames at scene changes, at moments mentioned in speech, and frames showing text are preferred.</li>
      <li>If you set <C>focus</C>, frames matching it rank higher.</li>
      <li>Near-duplicates are dropped and the rest are spread over the video, up to <C>max</C>.</li>
    </ol>
    <H2>Fields</H2>
    <Table head={['Field', 'Description']} rows={[
      [<C>index</C>, 'Position in the list, in time order.'],
      [<C>t</C>, 'Time in seconds.'],
      [<C>timecode</C>, 'Time as m:ss or h:mm:ss.'],
      [<C>image_url</C>, 'Signed JPEG URL, valid for 1 hour.'],
      [<C>width</C>, <>Pixel width; default 768.</>],
      [<C>height</C>, 'Pixel height.'],
      [<C>scene_score</C>, '0–1, how much the frame differs from the previous scene.'],
    ]} />
    <H2>Choosing how many</H2>
    <Table head={['Video', 'Suggested max']} rows={[
      ['Reel or Short, under 60 s', '4–8'],
      ['Tutorial, 2–10 min', '8–12'],
      ['Talk or long video', '12–24, or watch a part with start/end'],
    ]} />
    <p>Need more? Use <DocLink to="tool-frames">frames</DocLink> to fetch exact moments after watching.</p>
  </>
)

const Transcripts = () => (
  <>
    <p>The transcript is what is said in the video, split into timed segments.</p>
    <Code lang="json" code={`"transcript": {
  "language": "en",
  "segments": [
    { "start": 0.4, "end": 2.9, "text": "Okay, back foot on the tail.", "speaker": "S1" },
    { "start": 3.1, "end": 5.0, "text": "Front foot just behind the bolts.", "speaker": "S1" }
  ]
}`} />
    <H2>Details</H2>
    <ul>
      <li><strong>Language:</strong> detected automatically from 90+ languages. Set <C>language</C> if detection picks the wrong one, which can happen in very short clips.</li>
      <li><strong>Speakers:</strong> labelled <C>S1</C>, <C>S2</C> and so on. Labels are consistent within a video, not across videos.</li>
      <li><strong>Captions:</strong> if the platform provides captions written by the creator, Glance uses them for the text and its own timing for alignment.</li>
      <li><strong>Music only:</strong> when there's no speech, <C>transcript</C> has no segments and <C>audio.speech</C> is false.</li>
    </ul>
    <H3>Translation</H3>
    <p>Transcripts stay in the original language. Your model can translate, or set <C>focus</C> to something like "answer in English" to get the summary in English.</p>
  </>
)

const OnScreen = () => (
  <>
    <p>A lot of short videos carry their meaning in text: captions burned in, recipe amounts, slide titles, prices, signs. Glance reads it from the frames.</p>
    <Code lang="json" code={`"on_screen_text": [
  { "t": 15.2, "text": "4 tbsp oat flour", "kind": "caption" },
  { "t": 41.0, "text": "Q3 revenue +18%", "kind": "slide" },
  { "t": 52.5, "text": "OPEN 7AM–3PM", "kind": "scene" }
]`} />
    <Table head={['kind', 'Meaning']} rows={[
      [<C>caption</C>, 'Text added by the creator, such as burned-in subtitles or labels.'],
      [<C>slide</C>, 'Presentation slides or screen recordings.'],
      [<C>scene</C>, 'Text in the filmed world: signs, packaging, screens.'],
      [<C>ui</C>, 'Platform interface text, such as usernames. Usually filtered out.'],
    ]} />
    <p>Repeated text is merged: a caption that stays on screen for 5 seconds appears once, at the time it first appears.</p>
  </>
)

const MemoryC = () => (
  <>
    <p>Memory lets an agent recall videos it watched in earlier conversations: “the pancake Reel from last week”, “every Short about ollies”.</p>
    <H2>What is stored</H2>
    <p>A memory item for a watch holds the summary, the transcript, on-screen text, keyframes and the source details. A note holds your text. Both can have tags.</p>
    <H2>How recall works</H2>
    <p>Recall combines search by meaning (embeddings) with keyword search, then ranks by relevance and recency. Filters (<C>since</C>, <C>platform</C>, <C>tags</C>) apply before ranking.</p>
    <H2>When things are saved</H2>
    <Table head={['Setting', 'Behaviour']} rows={[
      ['Auto (default)', 'Every completed watch is saved.'],
      ['Ask', <>Only watches with <C>remember: true</C> are saved.</>],
      ['Off', 'Nothing is saved; recall returns nothing.'],
    ]} />
    <H2>Namespaces</H2>
    <p>If your app has many users, give each one a namespace so their memories never mix. Pass <C>namespace</C> on watch, recall and remember. Namespaces are created on first use.</p>
    <Code lang="json" code={`{ "url": "https://...", "remember": true, "namespace": "user_1042" }`} />
    <Callout kind="note"><p>Deleting a memory item deletes its stored frames and transcript too. See <DocLink to="privacy-security">Privacy & security</DocLink> for retention.</p></Callout>
  </>
)

const DatasetsC = () => (
  <>
    <p>A dataset is a set of short clips cut from your watches, each with labels, a caption, frames and the transcript for that span. Use them to fine-tune or evaluate video models.</p>
    <H2>Building</H2>
    <ol>
      <li>Glance watches any sources not yet watched.</li>
      <li>It finds the spans that match your instructions.</li>
      <li>Each span is cut to about <C>clip_length</C> seconds, at natural boundaries.</li>
      <li>Each clip is labelled (from your set, or free text) and captioned.</li>
    </ol>
    <H2>A clip record (JSONL)</H2>
    <Code lang="json" code={`{
  "clip_id": "clp_000412",
  "source": { "watch_id": "wt_8KfQ2a", "url": "https://...", "start": 12.0, "end": 18.0 },
  "label": "stretch-and-fold",
  "caption": "Two hands stretch the dough upward and fold it over itself.",
  "frames": ["frames/clp_000412/0000.jpg", "frames/clp_000412/0001.jpg"],
  "transcript": "now stretch it up and fold",
  "confidence": 0.86
}`} />
    <H2>Export formats</H2>
    <Table head={['Format', 'Best for']} rows={[
      [<C>jsonl</C>, 'Simple pipelines. One record per line, frames in a folder.'],
      [<C>webdataset</C>, 'Large-scale training with tar shards.'],
      [<C>hf</C>, 'Loading with the Hugging Face datasets library.'],
      [<C>coco</C>, 'Frame-level detection or captioning tools.'],
    ]} />
    <H2>Quality</H2>
    <p>Each clip has a <C>confidence</C>. Filter low-confidence clips, and review a sample before training. Labels are produced by models and can be wrong.</p>
    <Callout kind="warn"><p>You are responsible for having the rights to use source videos for training. Platform terms and copyright apply.</p></Callout>
  </>
)

const Sources = () => (
  <>
    <p>Glance reads public videos from links, and anything you upload.</p>
    <Table head={['Source', 'Examples', 'Notes']} rows={[
      ['YouTube', 'Videos, Shorts, live replays', 'Age-restricted and members-only videos need an upload.'],
      ['Instagram', 'Reels, video posts', 'Public accounts only.'],
      ['TikTok', 'Videos', 'Public accounts only.'],
      ['X', 'Video posts', 'Public posts only.'],
      ['Vimeo', 'Public videos', 'Password-protected videos need an upload.'],
      ['Web pages', 'News sites, blogs, docs', 'The main video on the page is used; pass a direct link to pick another.'],
      ['Direct files', '.mp4, .webm, .mov links', 'Must be publicly reachable.'],
      ['Uploads', 'Any file you have', <>See <DocLink to="api-uploads">Uploads</DocLink>.</>],
    ]} />
    <H2>What Glance doesn't do</H2>
    <ul>
      <li>It does not log in to any site, and never asks for your social media password.</li>
      <li>It does not get around paywalls, DRM, or private and age gates.</li>
      <li>It respects removals: if a video is deleted, re-watching it fails.</li>
    </ul>
    <Callout kind="note"><p>Platform support can change when sites change. The list above is for this preview; <DocLink to="changelog">the changelog</DocLink> notes changes.</p></Callout>
  </>
)

export const CONCEPTS: DocPage[] = [
  { slug: 'watch-object', title: 'The watch object', group: G, summary: 'Every field of a watch result.', keywords: 'schema fields response object', Body: WatchObject },
  { slug: 'keyframes', title: 'Keyframes', group: G, summary: 'How frames are picked and how many to ask for.', keywords: 'frames scene score images', Body: Keyframes },
  { slug: 'transcripts', title: 'Transcripts', group: G, summary: 'Timed speech, languages and speakers.', keywords: 'speech audio language speaker captions', Body: Transcripts },
  { slug: 'on-screen-text', title: 'On-screen text', group: G, summary: 'Captions, slides and signs read from frames.', keywords: 'ocr text captions slides', Body: OnScreen },
  { slug: 'memory', title: 'Memory', group: G, summary: 'What is stored, how recall ranks results, and namespaces per user.', keywords: 'memory recall namespace embeddings', Body: MemoryC },
  { slug: 'datasets', title: 'Datasets', group: G, summary: 'How clips are cut and labelled, the record format and exports.', keywords: 'dataset clips labels training export', Body: DatasetsC },
  { slug: 'sources', title: 'Supported sources', group: G, summary: 'Which sites and files work, and what Glance will not do.', keywords: 'youtube instagram tiktok x vimeo sites platforms', Body: Sources },
]
