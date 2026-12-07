# Glance

Landing site for **Glance**: let any AI agent (Claude, ChatGPT, Cursor, any MCP client) watch a Reel, YouTube Short or YouTube video from a link, use video datasets, and remember what it watched.

Built with React, Vite, Tailwind CSS 4 and Framer Motion.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build   # outputs to dist/
```

## Deploy

Deployed on Vercel. Settings live in `vercel.json` (Vite, `npm run build`, output `dist`).
Import the repository once at vercel.com/new; after that every push to `main` deploys to production
and every other branch gets a preview URL. The home page is served at `/` and the docs at `/docs/`.

## Structure

- `src/components/` one file per section (Hero, WatchDemo, Layers, Setup, Bento, UseCases, Compare, DataMemory, Closing)
- `src/components/AsciiField.tsx` the glowing character field; the hero plays a video as characters
- `src/components/Decode.tsx` headlines that resolve out of random glyphs
- `src/lib/scenes.ts` procedural video frames (no third-party imagery)
- `src/lib/data.ts` all page copy and sample data

Names, prices, dataset figures, the `glance-mcp` package and the `glance.video` domain are placeholders.
