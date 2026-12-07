import type { SceneKind } from './scenes'

export type Demo = {
  tab: string; plat: string; url: string; kind: SceneKind; len: string; sum: string
  ts: string[]; tr: [string, string][]; ost: string[]; q: string; a: string
}

export const DEMOS: Demo[] = [
  {
    tab: 'Instagram Reel', plat: 'Reel', url: 'instagram.com/reel/C9pK2…', kind: 'food', len: '0:32',
    sum: 'A 32-second recipe Reel. A cook mixes banana, eggs and oats, fries three small pancakes and tops them with raspberries. Ends with a prompt to save the recipe.',
    ts: ['0:00', '0:05', '0:11', '0:17', '0:24', '0:30'],
    tr: [['0:01', "Three ingredients, that's it."], ['0:06', 'One ripe banana, two eggs, half a cup of oats.'], ['0:14', 'Medium heat, two minutes a side.'], ['0:27', 'Save this for Sunday.']],
    ost: ['3-ingredient pancakes', 'No flour', 'Save for later'],
    q: 'How long does each side cook?', a: 'Two minutes a side on medium heat (0:14).',
  },
  {
    tab: 'YouTube Short', plat: 'Short', url: 'youtube.com/shorts/xK2…', kind: 'skate', len: '0:21',
    sum: 'A 21-second Short of a skater landing a kickflip, first at full speed, then twice in slow motion with arrows over the back foot.',
    ts: ['0:00', '0:03', '0:06', '0:10', '0:14', '0:19'],
    tr: [['0:02', 'Watch the back foot.'], ['0:08', 'Slow it down. The flick comes off the heel side.'], ['0:16', 'Land with both feet over the bolts.']],
    ost: ['Kickflip in 20s', 'Back foot', 'Over the bolts'],
    q: 'What is the tip in this video?', a: 'Flick off the heel side of the front foot and land over the bolts (0:08, 0:16).',
  },
  {
    tab: 'YouTube video', plat: 'YouTube', url: 'youtube.com/watch?v=Lq81…', kind: 'council', len: '41:08',
    sum: 'A 41-minute city council session on protected bike lanes for Elm Street. Public comment runs 12 minutes; the motion passes 5 to 2.',
    ts: ['0:00', '6:40', '12:15', '24:02', '35:30', '40:12'],
    tr: [['0:45', 'Item 4, the Elm Street bike lane proposal.'], ['12:20', 'Public comment is now closed.'], ['35:40', 'The motion carries, five to two.']],
    ost: ['Agenda item 4', 'Elm St. protected lanes', 'Vote: 5–2'],
    q: 'How did the vote go?', a: 'It passed 5 to 2 at 35:40, after 12 minutes of public comment.',
  },
]

export const LAYERS = [
  { n: 1, name: 'Frames', line: 'Every scene change, kept as a frame.', more: "Keyframes the agent's vision model can see, each with its timestamp." },
  { n: 2, name: 'Words', line: 'Everything said and shown, as text.', more: 'A timed transcript plus captions, overlays and product names read off the screen.' },
  { n: 3, name: 'Memory', line: 'Linked to everything it watched before.', more: 'Each video joins a searchable memory, connected by people, places, products and topics.' },
]

export type Step = { n: string; t: string; d: string; bar: string; copy: string; lines: { t: string; c?: 'c' | 'k' | 'g' | 'b' }[][] }
export const STEPS: Step[] = [
  {
    n: '01', t: 'Install in one command', d: 'Runs the Glance MCP server, or points your agent at the hosted one.', bar: 'npx glance-mcp', copy: 'npx glance-mcp@latest init',
    lines: [[{ t: '$ ', c: 'c' }, { t: 'npx glance-mcp@latest init' }], [], [{ t: 'glance ', c: 'b' }, { t: '0.4.0 (sample)', c: 'c' }], [{ t: 'video for agents: watch, datasets, memory', c: 'c' }], [], [{ t: 'COMMANDS', c: 'c' }], [{ t: 'watch    ', c: 'k' }, { t: 'watch  ask  frames' }], [{ t: 'memory   ', c: 'k' }, { t: 'remember  recall  forget' }], [{ t: 'data     ', c: 'k' }, { t: 'dataset.build  dataset.list  export' }], [], [{ t: '✓ ', c: 'g' }, { t: 'API key saved to ~/.glance' }]],
  },
  {
    n: '02', t: 'Connect your agent', d: 'Claude Code, Claude Desktop, ChatGPT, Cursor or any MCP client.', bar: 'claude mcp add', copy: 'claude mcp add glance -- npx glance-mcp@latest',
    lines: [[{ t: '$ ', c: 'c' }, { t: 'claude mcp add glance -- npx glance-mcp@latest' }], [{ t: '✓ ', c: 'g' }, { t: 'Added MCP server glance' }], [], [{ t: '# or in any MCP client config', c: 'c' }], [{ t: '{' }], [{ t: '  "mcpServers": {' }], [{ t: '    "glance": {', c: 'k' }], [{ t: '      "command": "npx",' }], [{ t: '      "args": ["glance-mcp@latest"]' }], [{ t: '    }' }], [{ t: '  }' }], [{ t: '}' }]],
  },
  {
    n: '03', t: 'Send it a link', d: 'Ask about any public video. Your agent watches it and remembers it.', bar: 'claude', copy: 'Watch https://instagram.com/reel/C9pK2 and give me the recipe',
    lines: [[{ t: '> ', c: 'c' }, { t: 'Watch instagram.com/reel/C9pK2… and give me the recipe' }], [], [{ t: '● glance.watch ', c: 'k' }, { t: 'reel · 0:32 · 6 frames', c: 'c' }], [{ t: '● glance.remember ', c: 'k' }, { t: 'saved to memory', c: 'c' }], [], [{ t: '3-ingredient pancakes', c: 'b' }], [{ t: '· 1 ripe banana, 2 eggs, ½ cup oats' }], [{ t: '· medium heat, 2 minutes a side ' }, { t: '(0:14)', c: 'c' }], [{ t: '· top with raspberries ' }, { t: '(0:24)', c: 'c' }]],
  },
]

export const USES = [
  { k: 'Marketing', who: 'Social and brand teams', ask: 'Watch these 12 Reels from this week and tell me what the top three hooks have in common.', get: ['Hook in the first 2 seconds, with timestamps', 'On-screen text and audio used', 'Side-by-side summary of all 12'], kind: 'dance' as SceneKind },
  { k: 'Research', who: 'Analysts, journalists, students', ask: 'Find where the council discussed parking in this 41-minute meeting and quote it.', get: ['Exact quotes with timestamps', 'Speakers and agenda items', 'Saved to memory for the next meeting'], kind: 'council' as SceneKind },
  { k: 'Shopping', who: 'Shopping and deal agents', ask: 'What jacket is she wearing in this Short, and where is it shown clearly?', get: ['Products and brands read off the screen', 'The clearest frame of each item', 'Links back to the second it appears'], kind: 'city' as SceneKind },
  { k: 'Trust & safety', who: 'Moderation and brand safety', ask: 'Does this video show anything unsafe for a kids’ channel?', get: ['Scene-by-scene description', 'Spoken and on-screen language', 'A reviewable trail of what was checked'], kind: 'skate' as SceneKind },
  { k: 'Learning', who: 'Anyone studying from video', ask: 'Turn this hour-long lecture into notes with the key diagrams.', get: ['Notes by section, with timestamps', 'The frames that hold diagrams', 'Questions to test yourself'], kind: 'mountain' as SceneKind },
]

export const DATASETS: [string, string, string, number, number][] = [
  ['Hands in the kitchen', 'Cutting, kneading, pouring, plating', 'action, tool, ingredient', 12400, 96],
  ['Street motion', 'Pedestrians, bikes and cars at crossings', 'box, track, class', 8900, 210],
  ['Sports technique', 'Short clips of tricks, swings and kicks', 'sport, move, outcome', 21300, 64],
  ['Talking heads', 'People speaking to camera, many languages', 'transcript, language, emotion', 40100, 520],
  ['Products on screen', 'Items shown in creator videos', 'brand, category, timestamp', 15700, 48],
]

export const MEMORY: [string, string, string, SceneKind, number][] = [
  ['3-ingredient pancakes', 'Instagram Reel · recipe, banana, oats', 'Tue 2 Dec', 'food', 5],
  ['Kickflip in slow motion', 'YouTube Short · skateboarding tip', 'Mon 1 Dec', 'skate', 105],
  ['Elm Street bike lane vote', 'YouTube · council meeting, passed 5–2', 'Fri 28 Nov', 'council', 205],
  ['Desert drive at golden hour', 'TikTok · travel, Morocco', 'Thu 27 Nov', 'desert', 41],
  ['Northern lights timelapse', 'YouTube Short · Tromsø, aurora', 'Wed 26 Nov', 'aurora', 52],
  ['Banana oat pancake, no eggs', 'Instagram Reel · vegan recipe', 'Mon 24 Nov', 'food', 63],
  ['Rooftop city at night', 'Instagram Reel · timelapse', 'Sat 22 Nov', 'city', 74],
]

export const TIERS = [
  { name: 'Free', amt: '$0', for: 'For trying it in your agent', items: ['60 minutes watched a month', '7-day memory', 'Public sample datasets'], cta: 'Start free', pro: false },
  { name: 'Pro', amt: '$29', for: 'For people who send their agent video every day', items: ['1,000 minutes a month', 'Unlimited memory', 'Datasets up to 5,000 clips', '$0.02 a minute after that'], cta: 'Get Pro', pro: true },
  { name: 'Scale', amt: 'Custom', for: 'For teams and products built on video', items: ['Volume pricing', 'Private datasets and licensing', 'Memory per user, with SSO', 'Support with an agreed response time'], cta: 'Talk to us', pro: false },
]

export const FAQ = [
  ['Which agents does Glance work with?', 'Any agent that speaks MCP, including Claude Code, Claude Desktop and Cursor, plus ChatGPT through an app and anything else through the REST API. The agent calls watch, ask or recall like any other tool.'],
  ['Which videos can it watch?', 'Public videos on Instagram, YouTube, TikTok and Vimeo, and files you upload. It does not open private videos or anything behind a login, and it follows each platform’s terms.'],
  ['What exactly does my agent get back?', 'A compact result: keyframes at each scene change, a timed transcript, text read off the screen, and a short summary. It is sized to fit in a context window, and every answer carries timestamps.'],
  ['Where is memory stored, and can I delete it?', 'Memory is private to your workspace. You can forget a single video, everything from one source, or all of it, at any time.'],
  ['Where do the datasets come from?', 'Curated sets use licensed or contributed footage. Datasets you build come from your own uploads and sources you have the rights to use.'],
  ['How is it priced?', 'By minutes of video watched. Memory and dataset limits depend on the plan, and the free plan needs no card.'],
]
