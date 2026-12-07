import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { USES } from '../lib/data'
import { Decode } from './Decode'
import { Frame } from './Frame'
import { Reveal } from './Reveal'

export function UseCases() {
  const [i, setI] = useState(0)
  const u = USES[i]
  return (
    <section id="uses" className="band">
      <div className="wrap">
        <Decode text="For Anyone Who Sends Video To An Agent." className="h2 max-w-[16ch]" />
        <Reveal><p className="lede mt-5">The same three tools, pointed at very different jobs.</p></Reveal>
        <Reveal delay={.1}>
          <div className="mt-12 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-line md:grid-cols-[auto_minmax(0,1fr)]">
            <div role="tablist" aria-orientation="vertical" className="flex overflow-x-auto border-b border-line md:flex-col md:border-b-0 md:border-r">
              {USES.map((x, n) => (
                <button key={x.k} role="tab" aria-selected={n === i} onClick={() => setI(n)}
                  className={`relative min-h-14 shrink-0 px-6 text-left font-mono text-[13px] uppercase tracking-[.08em] transition-colors md:w-56 ${n === i ? 'bg-panel2 text-white' : 'text-dim hover:text-mut'}`}>
                  {n === i && <motion.span layoutId="usebar" className="absolute inset-y-0 left-0 hidden w-0.5 bg-ice md:block" />}
                  {n === i && <motion.span layoutId="usebar-m" className="absolute inset-x-0 bottom-0 h-0.5 bg-ice md:hidden" />}
                  {x.k}
                </button>
              ))}
            </div>
            <div className="relative min-h-[380px] bg-panel p-[clamp(20px,3vw,40px)]">
              <AnimatePresence mode="wait">
                <motion.div key={u.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .3 }}
                  className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_160px]">
                  <div>
                    <span className="lab">{u.who}</span>
                    <p className="mt-5 font-mono text-[15px] leading-relaxed text-[#dfe3ff]"><span className="text-dim">&gt; </span>{u.ask}</p>
                    <div className="mt-8 lab">Glance gives the agent</div>
                    <ul className="mt-3 grid gap-2.5">
                      {u.get.map((g, n) => (
                        <motion.li key={g} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .15 + n * .1 }} className="flex gap-3 text-[17px]">
                          <span className="font-mono text-ice">+</span>{g}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                  <Frame kind={u.kind} seed={i * 17 + 3} ui w={180} h={320} className="hidden w-full rounded-2xl border border-line2 lg:block" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
