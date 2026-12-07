import { motion } from 'framer-motion'
import { AsciiField } from './AsciiField'
import { CopyCmd } from './CopyCmd'
import { Decode } from './Decode'

const ease = [0.22, 1, 0.36, 1] as const
const up = (d: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: .8, delay: d, ease } })

export function Hero() {
  return (
    <header id="top" className="relative -mt-[74px] min-h-[min(100svh,920px)] overflow-hidden px-[max(4vw,16px)] pb-[clamp(72px,9vw,120px)] pt-[clamp(150px,18vw,215px)]">
      <AsciiField mode="hero" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
      <div className="wrap relative">
        <Decode as="h1" text="Let Any Agent Watch Video." className="max-w-[11ch] text-[clamp(46px,7.4vw,104px)]" />
        <motion.p {...up(.5)} className="lede mt-5 max-w-[46ch]">
          Glance turns a Reel, a Short or a YouTube link into frames, words and memory your agent can use. One link in, the whole video out.
        </motion.p>
        <motion.div {...up(.65)} className="mt-9 flex flex-wrap gap-3">
          <a className="btn" href="#watch">See it watch <span aria-hidden>›</span></a>
          <CopyCmd cmd="npx glance-mcp@latest" />
        </motion.div>
        <motion.div {...up(.8)} className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 font-mono text-sm uppercase tracking-[.04em] text-[#c9ccd5]">
          <span className="lab mr-1">Works with</span>
          {['Claude', 'ChatGPT', 'Cursor', 'Gemini', 'Any MCP'].map(a => <span key={a}>{a}</span>)}
        </motion.div>
      </div>
    </header>
  )
}
