import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { useRef, useState } from 'react'
import { FAQ, TIERS } from '../lib/data'
import { AsciiField } from './AsciiField'
import { CopyCmd } from './CopyCmd'
import { Decode } from './Decode'
import { Wordmark } from './Logo'
import { Reveal } from './Reveal'
import { docs, link } from '../lib/links'

export function Pricing() {
  return (
    <section id="pricing" className="band">
      <div className="wrap">
        <div className="text-center"><Decode text="Pay For Minutes Watched." className="h2" /></div>
        <div className="mt-14 grid gap-[18px] md:grid-cols-3">
          {TIERS.map((t, n) => (
            <Reveal key={t.name} delay={n * .08}>
              <motion.div whileHover={{ y: -4 }} className={`panel grid h-full content-start gap-4 p-7 ${t.pro ? 'border-[#4a5a9e] shadow-[0_0_60px_-20px_rgba(127,155,255,.45)]' : ''}`}>
                <span className="lab">{t.name}</span>
                <div className="whitespace-nowrap text-[46px] leading-none tracking-[-.04em]">{t.amt}{t.amt.startsWith('$') && <small className="ml-1.5 font-mono text-[13px] tracking-normal text-dim">/ MONTH</small>}</div>
                <p className="text-mut">{t.for}</p>
                <ul className="grid gap-2 text-[15px] text-mut">{t.items.map(x => <li key={x}><span className="font-mono text-ice">+ </span>{x}</li>)}</ul>
                <a href={docs('', t.pro ? 'quickstart' : t.name === 'Free' ? 'quickstart' : 'pricing-billing')} className={`btn mt-2 ${t.pro ? '' : 'btn-ghost'}`}>{t.cta} <span aria-hidden>›</span></a>
              </motion.div>
            </Reveal>
          ))}
        </div>
        <p className="note mt-4 text-center">Sample pricing.</p>
      </div>
    </section>
  )
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="band">
      <div className="wrap max-w-[880px]">
        <div className="text-center"><Decode text="Frequently Asked Questions." className="h2" /></div>
        <div className="mt-12 grid gap-2.5">
          {FAQ.map(([q, a], n) => (
            <Reveal key={q} delay={n * .04}>
              <div className={`panel overflow-hidden transition-colors ${open === n ? 'border-line2' : ''}`}>
                <h3 className="m-0">
                  <button aria-expanded={open === n} aria-controls={`faq-${n}`} onClick={() => setOpen(open === n ? null : n)}
                    className="flex min-h-16 w-full items-center justify-between gap-6 px-6 text-left text-[17px] tracking-tight">
                    {q}
                    <motion.span animate={{ rotate: open === n ? 45 : 0 }} className="font-mono text-xl text-mut" aria-hidden>+</motion.span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {open === n && (
                    <motion.div id={`faq-${n}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .3, ease: [0.22, 1, 0.36, 1] }}>
                      <p className="max-w-[62ch] px-6 pb-6 text-mut">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Cta() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const s = useTransform(scrollYProgress, [0, 1], [.85, 1.15])
  const frames = [0, 1, 2, 3, 4]
  return (
    <section ref={ref} className="relative overflow-hidden border-t border-line px-[max(4vw,16px)] py-[clamp(110px,14vw,190px)] text-center">
      <motion.svg style={{ scale: s }} viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        {frames.map(n => { const k = n / 5, x = 40 + k * 300, y = 30 + k * 190; return <rect key={n} x={x} y={y} width={1000 - 2 * x} height={600 - 2 * y} fill="none" stroke="#23252e" /> })}
        {[[0, 0], [1000, 0], [0, 600], [1000, 600]].map(([x, y]) => <line key={`${x}${y}`} x1={x} y1={y} x2={x ? 660 : 340} y2={y ? 410 : 190} stroke="#1b1d24" />)}
        {[200, 500, 800].map(x => <line key={x} x1={x} y1="0" x2={340 + (x / 1000) * 320} y2="190" stroke="#16181e" />)}
      </motion.svg>
      <div className="relative">
        <span className="lab">{'{ Let’s talk }'}</span>
        <Decode text="Give Your Agent Eyes." className="mt-5 text-[clamp(42px,6.5vw,88px)]" />
        <Reveal><p className="lede mx-auto mt-5">One command, then send it a link.</p></Reveal>
        <Reveal delay={.1}><div className="mt-9 flex flex-wrap justify-center gap-3"><a className="btn" href={docs('', 'quickstart')}>Read the quickstart <span aria-hidden>›</span></a><CopyCmd cmd="npx glance-mcp@latest" /></div></Reveal>
      </div>
    </section>
  )
}

export function Footer({ root = '' }: { root?: string }) {
  const cols: [string, [string, string][]][] = [
    ['Product', [['How it works', link(root, '#how')], ['Use cases', link(root, '#uses')], ['Datasets', link(root, '#datasets')], ['Memory', link(root, '#memory')], ['Pricing', link(root, '#pricing')]]],
    ['Docs', [['Quickstart', docs(root, 'quickstart')], ['Connect Claude Code', docs(root, 'claude-code')], ['Tool reference', docs(root, 'tool-watch')], ['REST API', docs(root, 'rest-api')], ['Changelog', docs(root, 'changelog')]]],
    ['Company', [['FAQ', docs(root, 'faq')], ['Privacy & security', docs(root, 'privacy-security')], ['Supported sources', docs(root, 'sources')]]],
  ]
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="wrap grid gap-12 px-[max(4vw,16px)] py-16 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div>
          <div className="flex items-baseline gap-3"><Wordmark className="text-4xl" /><span className="font-mono text-sm text-dim">/ɡlɑːns/ noun</span></div>
          <ol className="mt-5 grid gap-2 font-mono text-[13.5px] text-mut">
            <li><span className="mr-3 text-dim">1</span>a brief look that takes in everything.</li>
            <li><span className="mr-3 text-dim">2</span>what your agent does to a video.</li>
          </ol>
          <p className="mt-6 inline-flex rounded border border-line px-3 py-2 font-mono text-[13px] text-mut">hello@glance.video</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {cols.map(([h, ls]) => (
            <div key={h}><p className="lab mb-4">{h}</p><ul className="grid gap-2.5 font-mono text-[13.5px] text-mut">{ls.map(([l, a]) => <li key={l}><a href={a} className="hover:text-white">{l}</a></li>)}</ul></div>
          ))}
        </div>
      </div>
      <div className="relative h-[clamp(140px,24vw,330px)] select-none" aria-hidden="true">
        <AsciiField mode="glow-bottom" />
        <div className="absolute inset-x-0 bottom-[-0.12em] flex justify-center px-4 text-[clamp(110px,24vw,340px)] text-white mix-blend-screen">
          <Wordmark />
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-3 px-[max(4vw,16px)] py-5 font-mono text-xs uppercase tracking-[.06em] text-dim">
        <span>© 2026 Glance</span><span>Sample product site · names, prices and figures are illustrative</span>
      </div>
    </footer>
  )
}
