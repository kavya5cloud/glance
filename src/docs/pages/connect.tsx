import type { DocPage } from '../types'
import { C, Callout, Code, DocLink, H2, H3, Table, Tabs } from '../ui'

const Prompts = () => (
  <>
    <H2>Prompts to try</H2>
    <ul>
      <li>“Watch this Reel and list every product shown, with the second it appears.”</li>
      <li>“Summarise this 40-minute talk in ten bullet points and give me the timestamps of the three best quotes.”</li>
      <li>“What did that skateboarding Short from yesterday say about the back foot?” (uses memory)</li>
      <li>“Build a dataset of 500 close-up clips of hands kneading dough from my uploads.”</li>
    </ul>
  </>
)

const ClaudeCode = () => (
  <>
    <p>Claude Code supports MCP servers from the command line. Once Glance is added, Claude can watch any link you mention and will ask for permission the first time it uses each tool.</p>
    <H2>Add the server</H2>
    <Tabs items={[
      { label: 'Local (stdio)', code: `claude mcp add glance -- npx glance-mcp@latest

# Pass the key explicitly instead of using ~/.glance/config.json
claude mcp add glance -e GLANCE_API_KEY=gl_live_... -- npx glance-mcp@latest` },
      { label: 'Hosted (HTTP)', code: `claude mcp add --transport http glance https://mcp.glance.video/mcp \\
  --header "Authorization: Bearer gl_live_..."` },
    ]} />
    <H3>Choose who gets it</H3>
    <Table head={['Flag', 'Where it is saved', 'Use when']} rows={[
      [<C>--scope local</C>, 'Your user settings, for this project only (default)', 'Trying Glance in one project.'],
      [<C>--scope project</C>, <C>.mcp.json</C>, 'Sharing the setup with your team through the repository. Leave the key out; each person uses glance init.'],
      [<C>--scope user</C>, 'Your user settings, all projects', 'You want Glance everywhere.'],
    ]} />
    <p>A project-scoped <C>.mcp.json</C> looks like this. It contains no key, so it is safe to commit:</p>
    <Code lang="json" title=".mcp.json" code={`{
  "mcpServers": {
    "glance": { "command": "npx", "args": ["glance-mcp@latest"] }
  }
}`} />
    <H2>Check it works</H2>
    <p>Run <C>claude mcp list</C> in your terminal, or type <C>/mcp</C> inside a session. Glance should show as connected with its tools listed. If it shows as failed, run <C>glance doctor</C>.</p>
    <H2>Skip permission prompts for read-only tools</H2>
    <p>Watching and recalling don't change anything, so many people allow them without a prompt. Add them to <C>.claude/settings.json</C>:</p>
    <Code lang="json" title=".claude/settings.json" code={`{
  "permissions": {
    "allow": ["mcp__glance__watch", "mcp__glance__ask", "mcp__glance__frames", "mcp__glance__recall"]
  }
}`} />
    <p>Leave <C>forget</C> and <C>dataset_build</C> on a prompt, since they delete data or start billable work.</p>
    <Prompts />
  </>
)

const ClaudeDesktop = () => (
  <>
    <p>Claude Desktop can use Glance either as a remote connector (nothing to install) or as a local server started from its config file.</p>
    <H2>Option 1: remote connector</H2>
    <ol>
      <li>Open <strong>Settings → Connectors</strong> and choose to add a custom connector.</li>
      <li>Enter the URL <C>https://mcp.glance.video/mcp</C>.</li>
      <li>Sign in to Glance when asked and pick the workspace to connect. No key is pasted; the connector uses OAuth.</li>
    </ol>
    <Callout kind="note"><p>Menu names can differ by plan and app version. If you don't see Connectors, use option 2.</p></Callout>
    <H2>Option 2: local server</H2>
    <p>Edit the Claude Desktop config file:</p>
    <Table head={['System', 'Config file']} rows={[
      ['macOS', <C>~/Library/Application Support/Claude/claude_desktop_config.json</C>],
      ['Windows', <C>%APPDATA%\Claude\claude_desktop_config.json</C>],
    ]} />
    <Code lang="json" title="claude_desktop_config.json" code={`{
  "mcpServers": {
    "glance": {
      "command": "npx",
      "args": ["glance-mcp@latest"],
      "env": { "GLANCE_API_KEY": "gl_live_..." }
    }
  }
}`} />
    <p>Quit Claude Desktop completely and open it again. Glance's tools appear in the tools menu of the message box.</p>
    <H2>Troubleshooting</H2>
    <ul>
      <li><strong>Server doesn't start:</strong> make sure <C>npx</C> is on the PATH that desktop apps see. On macOS, using the full path such as <C>/opt/homebrew/bin/npx</C> often fixes it.</li>
      <li><strong>Unauthorized:</strong> the key in <C>env</C> is wrong or revoked. Run <C>glance doctor</C> with the same key.</li>
    </ul>
    <Prompts />
  </>
)

const Cursor = () => (
  <>
    <p>Cursor reads MCP servers from a JSON file, either for one project or for every project.</p>
    <Table head={['Scope', 'File']} rows={[['This project', <C>.cursor/mcp.json</C>], ['All projects', <C>~/.cursor/mcp.json</C>]]} />
    <Tabs items={[
      { label: 'Local (stdio)', code: `{
  "mcpServers": {
    "glance": {
      "command": "npx",
      "args": ["glance-mcp@latest"],
      "env": { "GLANCE_API_KEY": "gl_live_..." }
    }
  }
}` },
      { label: 'Hosted (HTTP)', code: `{
  "mcpServers": {
    "glance": {
      "url": "https://mcp.glance.video/mcp",
      "headers": { "Authorization": "Bearer gl_live_..." }
    }
  }
}` },
    ]} />
    <p>Open Cursor's MCP settings to confirm Glance is enabled and its tools are listed. In Agent mode, Cursor calls the tools when a link appears in your request.</p>
    <Callout kind="tip"><p>For a project file you commit, drop the <C>env</C> block and let each developer run <C>glance init</C>.</p></Callout>
    <Prompts />
  </>
)

const ChatGPT = () => (
  <>
    <p>ChatGPT connects to remote MCP servers as custom connectors. Glance's hosted server supports this with OAuth sign-in, so there is nothing to install and no key to paste.</p>
    <H2>Add Glance</H2>
    <ol>
      <li>In ChatGPT, open the settings for connectors (on some plans this sits under a developer mode option).</li>
      <li>Create a custom connector with the URL <C>https://mcp.glance.video/mcp</C> and OAuth authentication.</li>
      <li>Sign in to Glance and pick a workspace.</li>
      <li>In a new chat, enable the Glance connector from the tools menu and send a video link.</li>
    </ol>
    <Callout kind="note"><p>Connector support and menu names depend on your ChatGPT plan and change over time. Your workspace admin may need to allow custom connectors.</p></Callout>
    <H2>What works</H2>
    <p>All read tools work in ChatGPT: <C>watch</C>, <C>ask</C>, <C>frames</C> and <C>recall</C>. Tools that write or start billable work ask for confirmation before running.</p>
    <H2>Using Glance from the OpenAI API</H2>
    <p>If you build on the OpenAI API rather than the ChatGPT app, pass Glance as a remote MCP tool with your key in the headers, or call the <DocLink to="rest-api">REST API</DocLink> from your own function tools.</p>
    <Prompts />
  </>
)

const Other = () => (
  <>
    <p>Glance works with any client that speaks MCP. Use stdio when the client can start a local command, and Streamable HTTP when it connects to a URL.</p>
    <H2>Generic configuration</H2>
    <Tabs items={[
      { label: 'stdio', code: `{
  "mcpServers": {
    "glance": {
      "command": "npx",
      "args": ["glance-mcp@latest"],
      "env": { "GLANCE_API_KEY": "gl_live_..." }
    }
  }
}` },
      { label: 'Streamable HTTP', code: `{
  "mcpServers": {
    "glance": {
      "url": "https://mcp.glance.video/mcp",
      "headers": { "Authorization": "Bearer gl_live_..." }
    }
  }
}` },
    ]} />
    <H2>VS Code</H2>
    <p>VS Code uses a <C>servers</C> key in <C>.vscode/mcp.json</C>:</p>
    <Code lang="json" title=".vscode/mcp.json" code={`{
  "servers": {
    "glance": { "type": "stdio", "command": "npx", "args": ["glance-mcp@latest"] }
  }
}`} />
    <H2>Agent frameworks</H2>
    <H3>Claude Agent SDK</H3>
    <Code lang="ts" code={`import { query } from '@anthropic-ai/claude-agent-sdk'

for await (const msg of query({
  prompt: 'Watch https://youtube.com/shorts/xK2... and explain the trick.',
  options: {
    mcpServers: {
      glance: { command: 'npx', args: ['glance-mcp@latest'], env: { GLANCE_API_KEY: process.env.GLANCE_API_KEY! } },
    },
    allowedTools: ['mcp__glance__watch', 'mcp__glance__ask'],
  },
})) console.log(msg)`} />
    <H3>Anything else</H3>
    <p>If a framework has no MCP support, call the <DocLink to="rest-api">REST API</DocLink> or the <DocLink to="sdks">SDKs</DocLink> from a normal function tool. Return the <C>summary</C>, transcript and keyframe URLs to the model.</p>
    <H2>Local HTTP server</H2>
    <p>To share one local server between several clients, run it over HTTP and point each client at it:</p>
    <Code code={`glance mcp --http --port 7420
# clients connect to http://127.0.0.1:7420/mcp`} />
    <Callout kind="warn"><p>The local HTTP server listens on 127.0.0.1 only. Don't expose it to a network: anyone who reaches it can use your key.</p></Callout>
  </>
)

const Sdks = () => (
  <>
    <p>The SDKs wrap the <DocLink to="rest-api">REST API</DocLink> with types, retries and helpers for long videos. They read <C>GLANCE_API_KEY</C> automatically.</p>
    <H2>Install</H2>
    <Tabs items={[
      { label: 'TypeScript', code: `npm install @glance-video/sdk` },
      { label: 'Python', code: `pip install glance-video` },
    ]} />
    <H2>Watch a video</H2>
    <Tabs items={[
      { label: 'TypeScript', code: `import Glance from '@glance-video/sdk'

const glance = new Glance() // uses GLANCE_API_KEY

const w = await glance.watch({
  url: 'https://www.instagram.com/reel/C9pK2...',
  keyframes: { max: 8 },
})

console.log(w.summary)
for (const s of w.transcript.segments) console.log(s.start, s.text)` },
      { label: 'Python', code: `from glance import Glance

glance = Glance()  # uses GLANCE_API_KEY

w = glance.watch(url="https://www.instagram.com/reel/C9pK2...", keyframes={"max": 8})

print(w.summary)
for s in w.transcript.segments:
    print(s.start, s.text)` },
    ]} />
    <H2>Long videos</H2>
    <p><C>watch</C> waits for long videos by default, polling the job until it finishes. Pass <C>wait: false</C> to get the job back immediately.</p>
    <Tabs items={[
      { label: 'TypeScript', code: `const job = await glance.watch({ url, wait: false })
// later
const w = await glance.jobs.wait(job.id, { timeoutMs: 10 * 60_000 })` },
      { label: 'Python', code: `job = glance.watch(url=url, wait=False)
# later
w = glance.jobs.wait(job.id, timeout=600)` },
    ]} />
    <H2>Ask, frames and memory</H2>
    <Tabs items={[
      { label: 'TypeScript', code: `const a = await glance.ask({ watchId: w.id, question: 'How long does each side cook?' })
const frames = await glance.frames({ watchId: w.id, from: 10, to: 20, every: 1 })
const hits = await glance.memory.recall({ query: 'pancake recipe', limit: 5 })` },
      { label: 'Python', code: `a = glance.ask(watch_id=w.id, question="How long does each side cook?")
frames = glance.frames(watch_id=w.id, start=10, end=20, every=1)
hits = glance.memory.recall(query="pancake recipe", limit=5)` },
    ]} />
    <H2>Errors and retries</H2>
    <p>Both SDKs retry rate-limited and transient errors up to 3 times with backoff. Other failures raise a <C>GlanceError</C> with <C>code</C>, <C>status</C> and <C>requestId</C>; see <DocLink to="errors">Errors</DocLink>.</p>
    <Tabs items={[
      { label: 'TypeScript', code: `import { GlanceError } from '@glance-video/sdk'
try {
  await glance.watch({ url })
} catch (e) {
  if (e instanceof GlanceError && e.code === 'private_video') { /* ask the user for a public link */ }
  else throw e
}` },
      { label: 'Python', code: `from glance import GlanceError
try:
    glance.watch(url=url)
except GlanceError as e:
    if e.code == "private_video":
        ...  # ask the user for a public link
    else:
        raise` },
    ]} />
  </>
)

export const CONNECT: DocPage[] = [
  { slug: 'claude-code', title: 'Claude Code', group: 'Connect your agent', summary: 'Add Glance to Claude Code, share the setup with your team, and skip prompts for read-only tools.', keywords: 'claude cli mcp add scope permissions', Body: ClaudeCode },
  { slug: 'claude-desktop', title: 'Claude Desktop', group: 'Connect your agent', summary: 'Use Glance in Claude Desktop as a remote connector or a local server.', keywords: 'desktop app connector config json', Body: ClaudeDesktop },
  { slug: 'cursor', title: 'Cursor', group: 'Connect your agent', summary: 'Configure Glance for one project or all projects in Cursor.', keywords: 'cursor ide mcp.json', Body: Cursor },
  { slug: 'chatgpt', title: 'ChatGPT', group: 'Connect your agent', summary: 'Connect Glance to ChatGPT as a custom connector with OAuth sign-in.', keywords: 'openai chatgpt connector oauth', Body: ChatGPT },
  { slug: 'other-clients', title: 'Other MCP clients', group: 'Connect your agent', summary: 'Generic stdio and HTTP setup, VS Code, agent frameworks and a shared local server.', keywords: 'vscode agent sdk http stdio framework', Body: Other },
  { slug: 'sdks', title: 'TypeScript & Python SDKs', group: 'Connect your agent', summary: 'Call Glance from your own code with typed clients, retries and long-video helpers.', keywords: 'sdk typescript python npm pip library', Body: Sdks },
]
