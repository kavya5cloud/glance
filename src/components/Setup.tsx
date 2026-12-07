import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useRef, useState } from 'react'
import { STEPS, type Step } from '../lib/data'
import { copyText, useMedia } from '../lib/hooks'
import { Decode } from './Decode'
import { Reveal } from './Reveal'
import { docs } from '../lib/links'

const COL = { c: 'text-dim', k: 'text-ice', g: 'text-ok', b: 'text-white font-medium' } as const

function Terminal({ s }: { s: Step }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="dither rounded-[10px] p-[clamp(18px,4vw,52px)]">
      <div className="flex min-h-[420px] flex-col rounded-lg border border-[#2d3140] bg-[#0e0f14] shadow-[0_20px_60px_-10px_rgba(0,0,0,.7)]">
        <div className="flex items-center gap-3.5 border-b border-line px-4 py-3.5 font-mono text-sm">
          <span className="flex gap-1.5"><i className="size-2.5 rounded-full bg-[#ff5f57]" /><i className="size-2.5 rounded-full bg-[#febc2e]" /><i className="size-2.5 rounded-full bg-[#28c840]" /></span>
          <span>{s.bar}</span>
          <button className="ml-auto min-h-8 rounded border border-line px-2.5 font-mono text-xs text-mut hover:text-white"
            onClick={async () => { await copyText(s.copy); setCopied(true); setTimeout(() => setCopied(false), 1400) }}>{copied ? 'Copied' : 'Copy'}</button>
        </div>
        <AnimatePresence mode="wait">
          <motion.pre key={s.n} className="m-0 flex-1 whitespace-pre-wrap break-words p-4.5 p-[18px] font-mono text-[13.5px] leading-[1.85] text-[#d6daf0]"
            initial="h" animate="s" exit={{ opacity: 0, transition: { duration: .12 } }} variants={{ h: {}, s: { transition: { staggerChildren: .05 } } }}>
            {s.lines.map((ln, i) => (
              <motion.div key={i} variants={{ h: { opacity: 0, x: -6 }, s: { opacity: 1, x: 0 } }} className="min-h-[1.85em]">
                {ln.map((p, j) => <span key={j} className={p.c ? COL[p.c] : undefined}>{p.t}</span>)}
              </motion.div>
            ))}
          </motion.pre>
        </AnimatePresence>
      </div>
    </div>
  )
}

function Card({ s, state, onClick }: { s: Step; state: number; onClick?: () => void }) {
  // state: 0 = current, >0 = steps behind the current one, <0 = not reached yet
  return (
    <motion.button
      onClick={onClick}
      aria-current={state === 0}
      className="panel absolute inset-x-0 top-0 grid min-h-[300px] cursor-pointer content-between p-8 text-left"
      initial={false}
      animate={state < 0 ? { opacity: 0, y: 90, rotate: 3, scale: .96 } : { opacity: state === 0 ? 1 : .45, y: -state * 34, rotate: 0, scale: 1 - state * .05 }}
      transition={{ type: 'spring', stiffness: 160, damping: 22 }}
      style={{ zIndex: 10 - Math.abs(state), borderImage: state === 0 ? 'linear-gradient(120deg,#a9dcff,#5a74ff) 1' : undefined }}
    >
      <b className="font-mono text-sm font-medium">{s.n}</b>
      <span className="mt-16 text-[clamp(24px,2.4vw,32px)] leading-tight tracking-tight">{s.t}</span>
      <small className="mt-10 text-[15px] text-mut">{s.d}</small>
    </motion.button>
  )
}

export function Setup() {
  const wide = useMedia('(min-width: 1024px)')
  const ref = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', v => { if (wide) setActive(Math.min(2, Math.max(0, Math.floor(v * 3.2 - .1)))) })

  const go = (n: number) => {
    const el = ref.current; if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + ((n + .45) / 3.2) * (el.offsetHeight - innerHeight), behavior: 'smooth' })
  }

  const head = (
    <div className="text-center">
      <Decode text="Set Up In Three Steps." className="h2" />
      <a href={docs('', 'quickstart')} className="mt-4 inline-block font-mono text-[13px] uppercase tracking-[.06em] text-mut hover:text-white">Read the full quickstart ›</a>
    </div>
  )
  const dots = (onPick: (n: number) => void) => (
    <div role="tablist" className="mt-6 flex justify-center gap-7 font-mono text-[15px]">
      {STEPS.map((s, n) => (
        <button key={s.n} role="tab" aria-selected={n === active} onClick={() => onPick(n)}
          className={`inline-flex min-h-10 items-center gap-2 transition-colors ${n === active ? 'text-white' : 'text-dim hover:text-mut'}`}>
          <span className={`size-1.5 rounded-full ${n === active ? 'bg-white' : 'bg-transparent'}`} />{['Install', 'Connect', 'Watch'][n]}
        </button>
      ))}
    </div>
  )

  if (!wide) return (
    <section id="setup" ref={ref} className="band">
      <div className="wrap">
        {head}{dots(setActive)}
        <Reveal className="mt-8">
          <div className="panel mb-4 p-6"><b className="font-mono text-sm">{STEPS[active].n}</b><p className="mt-2 text-2xl tracking-tight">{STEPS[active].t}</p><p className="mt-2 text-mut">{STEPS[active].d}</p></div>
          <Terminal s={STEPS[active]} />
        </Reveal>
      </div>
    </section>
  )

  return (
    <section id="setup" ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center px-[max(4vw,16px)] pt-16">
        <div className="wrap w-full">
          {head}{dots(go)}
          <div className="mt-10 grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-[clamp(32px,5vw,72px)]">
            <Terminal s={STEPS[active]} />
            <div className="relative h-[300px]">
              {STEPS.map((s, n) => <Card key={s.n} s={s} state={active - n} onClick={() => go(n)} />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
