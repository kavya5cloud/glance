import type { DocPage } from '../types'
import { FAQ } from '../../lib/data'
import { C, Callout, Code, DocLink, H2, H3, Table } from '../ui'

const G = 'Operations' as const

const Limits = () => (
  <>
    <Callout kind="note" title="Sample values"><p>Glance is in preview. The numbers on this page are placeholders that show how limits work, not final terms.</p></Callout>
    <H2>Per plan</H2>
    <Table head={['', 'Free', 'Pro', 'Scale']} rows={[
      ['Minutes watched a month', '60', '1,000, then $0.02/min', 'Custom'],
      ['Longest video', '10 min', '3 hours', '6 hours'],
      ['Concurrent watches', '2', '10', 'Custom'],
      ['Requests a minute', '30', '300', 'Custom'],
      ['Memory retention', '7 days', 'Unlimited', 'Configurable'],
      ['Dataset size', 'Sample sets only', '5,000 clips', 'Custom'],
      ['Upload size', '500 MB', '5 GB', '5 GB+'],
    ]} />
    <H2>Per request</H2>
    <Table head={['Limit', 'Value']} rows={[
      ['Keyframes per watch', '24'],
      ['Frames per frames call', '24'],
      ['Recall results', '25'],
      ['Note length', '4,000 characters'],
      ['Tags per item', '10'],
      ['Sources per dataset build', '1,000'],
    ]} />
    <H2>Rate limit headers</H2>
    <Code lang="text" code={`RateLimit-Limit: 300
RateLimit-Remaining: 287
RateLimit-Reset: 41`} />
    <p>When you go over, requests get <C>429 rate_limited</C> with a <C>Retry-After</C> header in seconds. The SDKs wait and retry for you.</p>
    <H2>Usage</H2>
    <p>Only the span you watch is billed, to the second. <C>ask</C>, <C>frames</C> and memory calls are not billed separately. Failed watches are free. When you run out of minutes on Free, watches return <C>quota_exceeded</C> until the month resets.</p>
  </>
)

const ERR: [string, number, string, string][] = [
  ['invalid_url', 400, 'The url is malformed, or no video was found on the page.', 'Check the link; try the direct video URL.'],
  ['invalid_request', 400, 'A parameter is missing or has the wrong type.', 'Read error.param and fix the request.'],
  ['unsupported_source', 422, 'Glance cannot read videos from this site.', 'Upload the file instead.'],
  ['private_video', 422, 'The video needs a login, is private, or was removed.', 'Ask for a public link or an upload.'],
  ['source_blocked', 422, 'The site refused to serve the video to Glance’s network.', 'Try again later, or upload the file.'],
  ['video_too_long', 422, 'The video is longer than your plan allows.', 'Watch part of it with start and end.'],
  ['unauthorized', 401, 'The key is missing, wrong or revoked.', 'Check GLANCE_API_KEY; run glance doctor.'],
  ['insufficient_scope', 403, 'The key lacks the scope this call needs.', 'Create a key with the scope.'],
  ['not_found', 404, 'The id does not exist or has expired.', 'Watch again, or check the id.'],
  ['rate_limited', 429, 'Too many requests.', 'Wait Retry-After seconds.'],
  ['quota_exceeded', 402, 'No minutes left this month.', 'Upgrade, or wait for the reset.'],
  ['processing_failed', 500, 'Glance could not process the video.', 'Retry once; contact support with the request id.'],
]

const Errors = () => (
  <>
    <p>Errors have an HTTP status and a body with a stable <C>code</C>. Write your handling against <C>code</C>; the <C>message</C> may change.</p>
    <Code lang="json" code={`{
  "error": {
    "code": "private_video",
    "message": "This video is private or requires a login.",
    "param": "url",
    "request_id": "req_7Bf2kQ"
  }
}`} />
    <H2>Codes</H2>
    <Table head={['Code', 'Status', 'Meaning', 'What to do']} rows={ERR.map(([c, s, m, d]) => [<C>{c}</C>, String(s), m, d])} />
    <H2>Retrying</H2>
    <p>Retry <C>rate_limited</C>, <C>processing_failed</C> and network errors with exponential backoff, and always send an <C>Idempotency-Key</C> so a retry never starts a second billed watch. Don't retry other 4xx errors: they will fail the same way.</p>
    <H2>In MCP</H2>
    <p>Tool errors come back as a tool result with <C>isError: true</C> and a text message that tells the model what to do next, for example asking the user for a public link. They don't break the conversation.</p>
  </>
)

const Privacy = () => (
  <>
    <Callout kind="note"><p>Glance is in preview. This page describes how the service is designed to handle data; it is not a contract. Formal terms will come with general availability.</p></Callout>
    <H2>What is stored</H2>
    <Table head={['Data', 'Kept for']} rows={[
      ['Watch results (summary, transcript, text, keyframes)', 'Your retention setting (default 30 days, or as long as it is in memory)'],
      ['Downloaded source video', 'Deleted after processing, usually within an hour'],
      ['Uploads', '7 days, or until watched with zero retention'],
      ['Memory items', 'Until you delete them, or your plan\'s memory limit'],
      ['Datasets', 'Until you delete them'],
      ['Request logs (no video content)', '30 days'],
    ]} />
    <H2>Retention settings</H2>
    <ul>
      <li><strong>Standard:</strong> results kept 30 days unless saved to memory.</li>
      <li><strong>Zero retention:</strong> results are returned and then deleted. Memory and <C>ask</C> on old watches don't work in this mode.</li>
    </ul>
    <H2>Deleting data</H2>
    <ul>
      <li>One item: <C>forget</C> or <C>DELETE /memory/{'{id}'}</C>.</li>
      <li>One end user: <C>DELETE /memory?namespace=…</C>.</li>
      <li>Everything: delete the workspace in settings. Deletion completes within 30 days, including backups.</li>
    </ul>
    <H2>Training</H2>
    <p>Your videos, results and memory are not used to train models. Curated sample datasets use footage that is licensed or contributed for that purpose.</p>
    <H2>Security</H2>
    <ul>
      <li>TLS for all traffic; data encrypted at rest.</li>
      <li>Keys are shown once and stored hashed. Scope them narrowly and rotate them.</li>
      <li>Frame and file URLs are signed and expire.</li>
      <li>The local MCP server listens on 127.0.0.1 only.</li>
    </ul>
    <H2>Content and rights</H2>
    <p>Glance only opens public videos and files you upload. You are responsible for how you use what it returns, including copyright and each platform's terms, especially when building datasets.</p>
    <H3>Reporting a problem</H3>
    <p>Report security issues or content concerns through the contact on the site. Include a request id if you have one.</p>
  </>
)

const Pricing = () => (
  <>
    <Callout kind="note" title="Sample pricing"><p>These prices are placeholders for the preview, shown to explain how billing works.</p></Callout>
    <Table head={['Plan', 'Price', 'Includes']} rows={[
      ['Free', '$0', '60 minutes a month, 7-day memory, sample datasets. No card.'],
      ['Pro', '$29 / month', '1,000 minutes, unlimited memory, datasets up to 5,000 clips, then $0.02 a minute.'],
      ['Scale', 'Custom', 'Volume pricing, private datasets, memory per user with SSO, agreed support.'],
    ]} />
    <H2>What counts as a minute</H2>
    <ul>
      <li>The span you watch, to the second. A 31-second Short is 0.52 minutes.</li>
      <li>Watching part of a video with <C>start</C>/<C>end</C> bills only that part.</li>
      <li>Watching the same link again within 24 hours returns the saved result and isn't billed again.</li>
      <li>Dataset builds bill the minutes of new sources they watch. Existing watches are free to reuse.</li>
      <li>Test keys and failed watches are never billed.</li>
    </ul>
    <H2>Example</H2>
    <p>An agent that watches 40 Reels (about 45 seconds each) and two 20-minute tutorials in a day uses 30 + 40 = 70 minutes.</p>
    <H2>Invoices and limits</H2>
    <p>Pro bills monthly; extra minutes are billed at the end of the month. Set a spending cap in billing settings: when reached, watches return <C>quota_exceeded</C> instead of adding cost.</p>
  </>
)

const Changelog = () => (
  <>
    <Callout kind="note" title="Sample entries"><p>Glance is in preview. These entries show the format the changelog will use; they are not a real release history.</p></Callout>
    {[
      ['Preview 0.4', ['Added the frames tool and GET /watches/{id}/frames.', 'watch now accepts start and end.', 'Memory namespaces for apps with many users.']],
      ['Preview 0.3', ['Dataset export to WebDataset and Hugging Face formats.', 'Webhooks: watch.completed, watch.failed, dataset.ready.']],
      ['Preview 0.2', ['Hosted MCP server with OAuth for Claude Desktop and ChatGPT.', 'On-screen text gains a kind field.']],
      ['Preview 0.1', ['First preview: watch, ask, recall, remember, forget.', 'CLI with init, mcp and doctor.']],
    ].map(([v, items]) => (
      <div key={v as string}>
        <H2>{v as string}</H2>
        <ul>{(items as string[]).map(i => <li key={i}>{i}</li>)}</ul>
      </div>
    ))}
  </>
)

const Faq = () => (
  <>
    {FAQ.map(([q, a]) => (
      <div key={q}>
        <H3>{q}</H3>
        <p>{a}</p>
      </div>
    ))}
    <H3>Does my agent need to support images?</H3>
    <p>No. Models without vision use the summary, transcript and on-screen text. Models with vision also look at the keyframes, which helps for anything visual.</p>
    <H3>How fast is it?</H3>
    <p>Short videos usually come back in a few seconds; longer ones take a fraction of their length. Watching part of a video is faster.</p>
    <H3>Can I self-host?</H3>
    <p>The MCP server runs locally (or in Docker as <C>ghcr.io/glance-video/glance-mcp</C>), but processing happens in Glance's cloud. A fully self-hosted option may come for Scale.</p>
    <H3>Something's broken. Where do I start?</H3>
    <p>Run <C>glance doctor</C>, then check <DocLink to="errors">Errors</DocLink>. If it's still unclear, contact support with the request id.</p>
  </>
)

export const OPS: DocPage[] = [
  { slug: 'limits', title: 'Limits & usage', group: G, summary: 'Plan limits, per-request limits, rate-limit headers and what is billed.', keywords: 'rate limit quota usage', Body: Limits },
  { slug: 'errors', title: 'Errors', group: G, summary: 'Every error code, what it means, and when to retry.', keywords: 'error codes retry status', Body: Errors },
  { slug: 'privacy-security', title: 'Privacy & security', group: G, summary: 'What is stored, for how long, how to delete it, and how it is protected.', keywords: 'privacy security retention delete gdpr', Body: Privacy },
  { slug: 'pricing-billing', title: 'Pricing & billing', group: G, summary: 'Plans, what counts as a minute, and spending caps.', keywords: 'price cost billing minutes plan', Body: Pricing },
  { slug: 'changelog', title: 'Changelog', group: G, summary: 'What changed in each preview release.', keywords: 'release notes versions', Body: Changelog },
  { slug: 'faq', title: 'FAQ', group: G, summary: 'Common questions about agents, videos, memory, datasets and pricing.', keywords: 'questions help', Body: Faq },
]
