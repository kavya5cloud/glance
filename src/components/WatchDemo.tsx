import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { DEMOS } from '../lib/data'
import { Frame } from './Frame'
import { Decode } from './Decode'
import { Reveal } from './Reveal'

const sec = (t: string) => t.split(':').reduce((a, b) => a * 60 + +b, 0)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const seedOf = (i: number, k: number) => i * 100 + k * 13 + 5

const list = { hidden: {}, show: { transition: { staggerChildren: 0.16 } } }
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: .4 } } }

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <motion.div variants={item} className="border-t border-line px-5 py-4">
      <div className="lab mb-2.5">{label}</div>
      {children}
    </motion.div>
  )
}

export function WatchDemo() {
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const viewRef = useRef(inView); viewRef.current = inView
  const [i, setI] = useState(0)
  const [run, setRun] = useState(0)
  const [typed, setTyped] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [phase, setPhase] = useState<'typing' | 'watching' | 'done'>('typing')
  const [k, setK] = useState(0)
  const [started, setStarted] = useState(false)
  const paused = useRef(false)
  const v = DEMOS[i]

  useEffect(() => { if (inView) setStarted(true) }, [inView])

  useEffect(() => {
    if (!started) return
    let dead = false
    paused.current = false
    ;(async () => {
      const full = 'https://' + DEMOS[i].url
      setK(0)
      if (reduce) { setUrl(typed ?? full); setPhase('done'); return }
      setPhase('typing')
      if (typed === null) { for (let n = 1; n <= full.length; n++) { if (dead || paused.current) return; setUrl(full.slice(0, n)); await wait(24) } }
      setPhase('watching')
      for (let s = 1; s <= 6; s++) { await wait(560); if (dead) return; setK(s % 6) }
      setPhase('done'); setK(0)
      await wait(6500)
      while (!dead && !viewRef.current) await wait(800)
      if (!dead && !paused.current && typed === null) { setI(n => (n + 1) % DEMOS.length); setRun(r => r + 1) }
    })()
    return () => { dead = true }
  }, [i, run, typed, reduce, started])

  const play = (n: number, t: string | null = null) => { setTyped(t); setI(n); setRun(r => r + 1) }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const u = url.trim().toLowerCase(); if (!u) return
    play(u.includes('instagram') || u.includes('tiktok') ? 0 : u.includes('shorts') ? 1 : u.includes('youtu') ? 2 : 0, url.trim())
  }

  return (
    <section id="watch" className="band">
      <div className="wrap">
        <Decode text="One Link In. The Whole Video Out." className="h2" />
        <Reveal><p className="lede mt-5">Glance cuts at every scene change, transcribes the audio, reads the text on screen and writes a short summary. Every answer points to a second in the video.</p></Reveal>
        <Reveal delay={.1}>
          <div ref={box} className="mt-11 rounded-2xl border border-line bg-panel/90 p-[clamp(12px,2vw,22px)]">
            <form onSubmit={submit} className="flex items-center gap-2.5 rounded-lg border border-line bg-bg py-1.5 pl-3 pr-1.5 focus-within:border-blue">
              <label htmlFor="url" className="sr-only">Video link</label>
              <span className="shrink-0 rounded-[3px] bg-panel2 px-2 py-1 font-mono text-xs uppercase tracking-[.08em] text-mut">{v.plat}</span>
              <input id="url" type="url" inputMode="url" autoComplete="off" value={url} placeholder="Paste a Reel, Short or YouTube link"
                onChange={e => { paused.current = true; setUrl(e.target.value) }}
                className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-base text-ink outline-none placeholder:text-dim" />
              <button className="btn">Watch <span aria-hidden>›</span></button>
            </form>
            <div role="tablist" className="mx-1 mt-4 flex flex-wrap items-center gap-x-6 gap-y-1.5 font-mono text-[13px] uppercase tracking-[.06em]">
              <span className="lab">Try</span>
              {DEMOS.map((d, n) => (
                <button key={d.tab} role="tab" aria-selected={n === i} onClick={() => play(n)}
                  className={`inline-flex min-h-9 items-center gap-2 transition-colors ${n === i ? 'text-white' : 'text-dim hover:text-mut'}`}>
                  <span className={`size-1.5 rounded-full ${n === i ? 'bg-white' : 'bg-transparent'}`} />{d.tab}
                </button>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-[clamp(18px,3vw,36px)] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
              <div className="relative mx-auto m-2 aspect-[9/16] w-full max-w-[210px] overflow-hidden rounded-[26px] border border-[#2e3140] bg-black shadow-[0_0_0_6px_#0a0b0e,0_0_0_7px_var(--color-line),0_30px_80px_-30px_rgba(127,155,255,.35)] md:max-w-none">
                <Frame kind={v.kind} seed={seedOf(i, k)} ui w={360} h={640} className="block size-full" />
                <span className="absolute left-3 top-3 rounded-[3px] bg-black/55 px-2 py-0.5 font-mono text-xs text-white">{v.ts[k]} / {v.len}</span>
                <motion.span animate={{ opacity: phase === 'watching' ? 1 : 0 }} className="absolute right-3 top-3 rounded-[3px] bg-ice px-2 py-0.5 font-mono text-[11px] font-medium tracking-[.08em] text-black">WATCHING</motion.span>
                <motion.span className="absolute bottom-0 left-0 h-0.5 bg-ice" animate={{ width: `${(sec(v.ts[k]) / sec(v.len)) * 100}%` }} transition={{ duration: .5 }} />
              </div>

              <div className="min-h-[420px] overflow-hidden rounded-[10px] border border-line bg-panel">
                <div className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-1.5 bg-panel2 px-5 py-4">
                  <code className="break-all font-mono text-[13px] text-[#dfe3ff]">glance.watch("https://{v.url}")</code>
                  <span className={`whitespace-nowrap font-mono text-xs tracking-[.04em] ${phase === 'done' ? 'text-[#c5f5d4]' : 'text-mut'}`}>
                    <motion.i className={`mr-2 inline-block size-[7px] rounded-full align-[1px] ${phase === 'done' ? 'bg-ok' : 'bg-ice'}`}
                      animate={phase === 'done' ? { opacity: 1 } : { opacity: [1, .3, 1] }} transition={{ repeat: phase === 'done' ? 0 : Infinity, duration: 1 }} />
                    {phase === 'typing' ? 'QUEUED' : phase === 'watching' ? 'WATCHING' : 'WATCHED'}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  {phase !== 'typing' && (
                    <motion.div key={`${i}-${run}`} variants={list} initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: .15 } }}>
                      <Row label="Keyframes">
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                          {v.ts.map((t, n) => (
                            <motion.button key={n} variants={item} onClick={() => setK(n)} className="text-left font-mono text-xs text-dim">
                              <Frame kind={v.kind} seed={seedOf(i, n)} className={`mb-1 block aspect-[9/16] w-full rounded-[5px] outline-offset-2 transition-[outline-color] ${n === k ? 'outline-2 outline-ice' : 'outline-1 outline-line'} outline`} />
                              {t}
                            </motion.button>
                          ))}
                        </div>
                      </Row>
                      <Row label="Transcript">
                        <ul className="grid gap-1">
                          {v.tr.map(([t, s]) => <li key={t} className="grid grid-cols-[4.4em_minmax(0,1fr)] gap-2"><time className="pt-0.5 font-mono text-[13.5px] text-dim">{t}</time><span>{s}</span></li>)}
                        </ul>
                      </Row>
                      <Row label="On-screen text">
                        <div className="flex flex-wrap gap-2">{v.ost.map(s => <span key={s} className="rounded-[3px] border border-line px-2.5 py-0.5 text-sm text-[#d8dbe4]">{s}</span>)}</div>
                      </Row>
                      <Row label={`Summary · ${v.len}`}><p>{v.sum}</p></Row>
                      <Row label="glance.ask"><p className="font-medium">{v.q}</p><p className="text-mut">{v.a}</p></Row>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </Reveal>
        <p className="note mt-3.5">Sample links and results. Any link you paste plays the closest sample.</p>
      </div>
    </section>
  )
}
