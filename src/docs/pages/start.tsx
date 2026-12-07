import type { DocPage } from '../types'
import { C, Callout, Cards, Code, DocLink, H2, H3, Step, Steps, Table, Tabs } from '../ui'

const Introduction = () => (
  <>
    <Callout kind="warn" title="Preview">
      <p>Glance is in preview. These docs describe the planned product and API. Package names, endpoints, limits and prices are placeholders and may change before launch.</p>
    </Callout>
    <p>Glance lets an AI agent <strong>watch video</strong>. Give it a link to an Instagram Reel, a YouTube Short, a full YouTube video, a TikTok, a Vimeo video or a file you upload, and your agent gets back what a person would take away from watching it: the important frames, every word that was said, the text that appeared on screen, and a short summary, all with timestamps.</p>
    <p>Most agents today can only read a video's page: its title and maybe a caption. Glance closes that gap with three capabilities that work in any agent through the <a href="https://modelcontextprotocol.io" target="_blank" rel="noreferrer">Model Context Protocol</a> (MCP) or a plain REST API.</p>

    <H2>What Glance does</H2>
    <Table head={['Capability', 'What your agent can do', 'Main tools']} rows={[
      [<strong>Watch</strong>, 'Turn a link into keyframes, a timed transcript, on-screen text and a summary. Ask questions and get answers that point to the second.', <><C>watch</C> <C>ask</C> <C>frames</C></>],
      [<strong>Memory</strong>, 'Remember every video it has watched and search them later in plain words, across sessions and across tools.', <><C>remember</C> <C>recall</C> <C>forget</C></>],
      [<strong>Datasets</strong>, 'Use curated, licensed video datasets, or describe one and have clips collected, cut and labelled for you.', <><C>dataset_build</C> <C>dataset_list</C> <C>dataset_export</C></>],
    ]} />

    <H2>How a link becomes something an agent can use</H2>
    <p>When your agent calls <C>watch</C> with a link, Glance fetches the video, cuts it at every scene change, transcribes the audio, reads the text on screen and writes a summary. The whole result is sized to fit inside a model's context window: a 30-second Reel typically comes back as six frames and a few hundred words of text. Long videos are processed in the background and your agent is told when they are ready.</p>
    <p>Every part of the result carries timestamps, so when the agent answers a question it can say <em>where</em> in the video the answer is, and you can check it.</p>
    <p>Read <DocLink to="how-it-works">How it works</DocLink> for the full pipeline.</p>

    <H2>Ways to use Glance</H2>
    <ul>
      <li><strong>In an agent you already use.</strong> Add the Glance MCP server to Claude Code, Claude Desktop, Cursor, ChatGPT or any MCP client. The agent decides when to watch.</li>
      <li><strong>In your own product.</strong> Call the REST API or use the TypeScript and Python SDKs to add video understanding to your app or pipeline.</li>
      <li><strong>From the command line.</strong> The <C>glance</C> CLI runs the MCP server and can also watch a link directly, which is handy for testing.</li>
    </ul>

    <H2>Where to go next</H2>
    <Cards items={[
      { to: 'quickstart', title: 'Quickstart', desc: 'Get a key, connect your agent and watch your first Reel in about five minutes.' },
      { to: 'tools-overview', title: 'MCP tools', desc: 'Every tool your agent can call, with parameters and example results.' },
      { to: 'rest-api', title: 'REST API', desc: 'Endpoints, authentication, errors and pagination for building on Glance.' },
      { to: 'watch-object', title: 'The watch result', desc: 'The full shape of what comes back from a watched video.' },
    ]} />
  </>
)

const Quickstart = () => (
  <>
    <p>This guide takes you from nothing to an agent that can watch a Reel. You need an agent that supports MCP (this guide uses Claude Code) and Node.js 18 or later.</p>
    <Steps>
      <Step title="Create an API key">
        <p>Sign in to the Glance dashboard, open <strong>API keys</strong> and choose <strong>Create key</strong>. Copy the key: it starts with <C>gl_live_</C> and is shown only once. See <DocLink to="authentication">Authentication</DocLink> for key types and scopes.</p>
      </Step>
      <Step title="Install and log in">
        <p>Run the installer. It saves your key to <C>~/.glance/config.json</C> so you don't have to paste it into every agent.</p>
        <Code code={`npx glance-mcp@latest init
# Paste your API key when asked
glance doctor   # checks your key, network and version`} />
      </Step>
      <Step title="Connect your agent">
        <p>Add Glance as an MCP server. Pick your client:</p>
        <Tabs items={[
          { label: 'Claude Code', code: `claude mcp add glance -- npx glance-mcp@latest` },
          { label: 'Cursor', code: `// .cursor/mcp.json
{
  "mcpServers": {
    "glance": { "command": "npx", "args": ["glance-mcp@latest"] }
  }
}` },
          { label: 'Any MCP client', code: `{
  "mcpServers": {
    "glance": {
      "url": "https://mcp.glance.video/mcp",
      "headers": { "Authorization": "Bearer gl_live_..." }
    }
  }
}` },
        ]} />
        <p>Detailed guides: <DocLink to="claude-code">Claude Code</DocLink>, <DocLink to="claude-desktop">Claude Desktop</DocLink>, <DocLink to="cursor">Cursor</DocLink>, <DocLink to="chatgpt">ChatGPT</DocLink>, <DocLink to="other-clients">other clients</DocLink>.</p>
      </Step>
      <Step title="Watch your first video">
        <p>Start a new session and send your agent a public video link with a question:</p>
        <Code lang="prompt" code={`Watch https://www.instagram.com/reel/C9pK2... and give me the recipe with timestamps.`} />
        <p>The agent calls <C>watch</C>, reads the frames, transcript and on-screen text, and answers. You'll see the tool call in your client, for example:</p>
        <Code lang="text" title="tool result (shortened)" code={`watch · reel · 0:32 · 6 keyframes · 4 transcript lines · 3 on-screen texts
summary: A 32-second recipe Reel. A cook mixes banana, eggs and oats...
saved to memory as mem_3k9x`} />
      </Step>
      <Step title="Ask a follow-up">
        <p>Because the video was saved to memory, the agent can come back to it later without watching again:</p>
        <Code lang="prompt" code={`What was the cooking time in that pancake Reel from earlier?`} />
        <p>The agent calls <C>recall</C>, finds the Reel and answers from the stored transcript: “two minutes a side (0:14)”.</p>
      </Step>
    </Steps>

    <H2>Try it without an agent</H2>
    <p>You can watch a link straight from the terminal to see the raw result:</p>
    <Code code={`glance watch "https://www.youtube.com/shorts/xK2..." --json > result.json`} />

    <H2>Next steps</H2>
    <Cards items={[
      { to: 'tool-watch', title: 'Tune watch', desc: 'Control how many frames you get, the transcript language and summary length.' },
      { to: 'memory', title: 'Use memory well', desc: 'Tags, scopes and how recall ranks results.' },
      { to: 'sdks', title: 'Build with the SDKs', desc: 'Call Glance from TypeScript or Python.' },
      { to: 'limits', title: 'Limits', desc: 'Video length, rate limits and file sizes.' },
    ]} />
  </>
)

const HowItWorks = () => (
  <>
    <p>Every watch goes through the same six stages. Knowing them helps you choose parameters and explain answers to your users.</p>
    <Table head={['Stage', 'What happens', 'What your agent gets']} rows={[
      ['1. Fetch', 'Glance resolves the link, checks the video is public and supported, and downloads the media. Uploaded files skip this step.', <><C>source</C>: platform, author, title, duration</>],
      ['2. Cut', 'A scene detector scores every frame for visual change. Glance keeps the frame at each strong change, then trims to your frame budget, keeping the most distinct ones.', <><C>keyframes</C>: images with timestamps</>],
      ['3. Listen', 'If the platform has captions, Glance uses them and aligns them to the audio. Otherwise it transcribes speech, detects the language and, if asked, separates speakers.', <><C>transcript</C>: timed segments</>],
      ['4. Read', 'Text on screen is read from frames across the whole video, not just keyframes, then merged so a caption shown for five seconds appears once.', <><C>on_screen_text</C>: captions, overlays, labels</>],
      ['5. Summarise', 'A summary is written from the frames, transcript and on-screen text together, with timestamps for each claim.', <><C>summary</C></>],
      ['6. Remember', 'Unless you turn it off, the result is indexed into your workspace memory so later recalls can find it.', <><C>memory_id</C></>],
    ]} />

    <H2>Sync and async</H2>
    <p>Short videos are returned in the same call. Videos longer than the sync threshold (see <DocLink to="limits">Limits</DocLink>) return a job instead. Over MCP the tool result tells the agent the video is processing and gives an id it can check with <C>watch</C> again; over REST you poll <C>GET /v1/jobs/{'{id}'}</C> or receive a <DocLink to="webhooks">webhook</DocLink>.</p>

    <H2>Caching</H2>
    <p>Results are cached per video and per set of parameters. When any agent in your workspace watches the same link with the same options again, the cached result is returned immediately and is not billed. Pass <C>refresh: true</C> to force a new watch, for example when a creator has edited a video.</p>

    <H2>What Glance does not do</H2>
    <ul>
      <li>It does not open private videos, videos behind a login or paywall, or stories that have expired.</li>
      <li>It does not keep the source video file after processing. Frames and text are kept as described in <DocLink to="privacy-security">Privacy & security</DocLink>.</li>
      <li>It does not identify people by face. It describes what is visible and reads names only when they appear as text or are spoken.</li>
    </ul>

    <H2>Choosing a frame budget</H2>
    <H3>Short-form video</H3>
    <p>For Reels, Shorts and TikToks the default of up to 8 frames covers almost every cut. Raise it to 12 for fast-cut edits.</p>
    <H3>Long-form video</H3>
    <p>For talks, meetings and tutorials, use 24 to 48 frames and rely on the transcript. If the agent needs to see a specific moment, it can call <C>frames</C> for a time range afterwards rather than you raising the budget for every video.</p>
  </>
)

const Installation = () => (
  <>
    <p>Glance runs in two ways. The <strong>hosted server</strong> needs nothing installed: you point your client at a URL. The <strong>local server</strong> runs on your machine through <C>npx</C> and talks to the Glance API. Both expose the same tools. Video processing always happens in the Glance cloud, so you don't need ffmpeg or a GPU.</p>

    <H2>Requirements</H2>
    <Table head={['For', 'You need']} rows={[
      ['Hosted server', 'An MCP client that supports remote servers over Streamable HTTP, and an API key.'],
      ['Local server', 'Node.js 18 or later, and an API key.'],
      ['SDKs', 'Node.js 18+ for TypeScript; Python 3.9+ for Python.'],
    ]} />

    <H2>Install the CLI</H2>
    <Tabs items={[
      { label: 'npx', code: `# Runs the latest version each time; nothing to keep updated
npx glance-mcp@latest init` },
      { label: 'npm', code: `npm install -g glance-mcp
glance init` },
      { label: 'Docker', code: `docker run --rm -i \\
  -e GLANCE_API_KEY=gl_live_... \\
  ghcr.io/glance-video/glance-mcp:latest` },
    ]} />
    <p><C>glance init</C> asks for your API key, checks it and writes <C>~/.glance/config.json</C>. You can skip the prompt with <C>glance init --key gl_live_...</C> or by setting <C>GLANCE_API_KEY</C>.</p>

    <H2>Use the hosted server</H2>
    <p>If your client supports remote MCP servers, you can skip the install entirely:</p>
    <Code lang="json" code={`{
  "mcpServers": {
    "glance": {
      "url": "https://mcp.glance.video/mcp",
      "headers": { "Authorization": "Bearer gl_live_..." }
    }
  }
}`} />

    <H2>Check your setup</H2>
    <Code code={`glance doctor`} />
    <Code lang="text" title="output" code={`✓ glance-mcp 0.4.0
✓ API key found (env GLANCE_API_KEY), workspace "acme"
✓ api.glance.video reachable (84 ms)
✓ scopes: watch, memory, datasets`} />

    <H2>CLI commands</H2>
    <Table head={['Command', 'What it does']} rows={[
      [<C>glance init</C>, 'Save an API key and check it.'],
      [<C>glance mcp</C>, 'Start the MCP server over stdio. This is what clients run.'],
      [<C>glance mcp --http --port 7420</C>, 'Start the MCP server over Streamable HTTP on localhost.'],
      [<C>glance watch &lt;url&gt;</C>, 'Watch a link and print the result. Add --json for the raw object.'],
      [<C>glance recall "&lt;query&gt;"</C>, 'Search your video memory.'],
      [<C>glance doctor</C>, 'Check key, network, version and scopes.'],
      [<C>glance logout</C>, 'Remove the saved key from this machine.'],
    ]} />

    <H2>Update and uninstall</H2>
    <p>With <C>npx glance-mcp@latest</C> you always run the newest version. For a global install, run <C>npm update -g glance-mcp</C>. To remove everything, run <C>glance logout</C>, then <C>npm uninstall -g glance-mcp</C>, and delete <C>~/.glance</C>.</p>
  </>
)

const Authentication = () => (
  <>
    <p>Every request to Glance is made with an API key that belongs to a <strong>workspace</strong>. Usage, memory and datasets are all scoped to that workspace.</p>

    <H2>Key types</H2>
    <Table head={['Prefix', 'Use', 'Billing']} rows={[
      [<C>gl_live_</C>, 'Production use from agents and apps.', 'Billed by minutes watched.'],
      [<C>gl_test_</C>, 'Development. Returns fixed sample results for any link and never fetches real videos.', 'Free.'],
    ]} />

    <H2>Where Glance looks for your key</H2>
    <p>The CLI, local MCP server and SDKs look in this order and use the first key they find:</p>
    <ol>
      <li>A key passed explicitly, such as <C>--key</C> or <C>new Glance({'{'} apiKey {'}'})</C>.</li>
      <li>The <C>GLANCE_API_KEY</C> environment variable.</li>
      <li>The file <C>~/.glance/config.json</C> written by <C>glance init</C>.</li>
    </ol>
    <p>For the REST API and the hosted MCP server, send the key as a bearer token:</p>
    <Code code={`curl https://api.glance.video/v1/me \\
  -H "Authorization: Bearer $GLANCE_API_KEY"`} />

    <H2>Scopes</H2>
    <p>When you create a key you can limit what it may do. An agent that only needs to watch videos doesn't need permission to delete memory.</p>
    <Table head={['Scope', 'Allows']} rows={[
      [<C>watch</C>, 'watch, ask, frames, uploads'],
      [<C>memory:read</C>, 'recall'],
      [<C>memory:write</C>, 'remember, forget'],
      [<C>datasets:read</C>, 'dataset_list, dataset_export'],
      [<C>datasets:write</C>, 'dataset_build'],
    ]} />
    <p>A call outside a key's scopes fails with <C>403 insufficient_scope</C>, and the MCP server hides tools the key can't use, so the agent never tries them.</p>

    <H2>Rotate and revoke keys</H2>
    <p>Create the new key first, update your agents, then revoke the old key in the dashboard. Revocation takes effect within a minute. If a key leaks, revoke it immediately: you can see its last use and the calls it made under <strong>API keys → Activity</strong>.</p>
    <Callout kind="warn"><p>Never commit a key to a repository or paste it into a shared MCP config. Use <C>GLANCE_API_KEY</C> or <C>glance init</C> so each person's key stays on their own machine.</p></Callout>

    <H2>Workspaces and teams</H2>
    <p>A workspace holds members, keys, memory and datasets. Members with the <strong>Admin</strong> role can create keys and see usage. Memory is shared within a workspace by default; see <DocLink to="memory">Memory</DocLink> to scope it per user or per agent.</p>
  </>
)

export const START: DocPage[] = [
  { slug: 'introduction', title: 'Introduction', group: 'Get started', summary: 'What Glance is, what your agent gets from a video link, and where to start.', keywords: 'overview what is', Body: Introduction },
  { slug: 'quickstart', title: 'Quickstart', group: 'Get started', summary: 'Go from nothing to an agent that can watch a Reel in about five minutes.', keywords: 'start setup first', Body: Quickstart },
  { slug: 'how-it-works', title: 'How it works', group: 'Get started', summary: 'The six stages every watch goes through, from fetching the link to saving it to memory.', keywords: 'pipeline architecture cache async', Body: HowItWorks },
  { slug: 'installation', title: 'Installation', group: 'Get started', summary: 'Install the CLI and local MCP server, or use the hosted server with nothing to install.', keywords: 'install cli npm docker npx doctor', Body: Installation },
  { slug: 'authentication', title: 'Authentication', group: 'Get started', summary: 'API keys, where Glance looks for them, scopes, rotation and workspaces.', keywords: 'api key token scopes security', Body: Authentication },
]
