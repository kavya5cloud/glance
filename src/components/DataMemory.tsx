import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { DATASETS, MEMORY } from '../lib/data'
import { Decode } from './Decode'
import { Frame } from './Frame'
import { Reveal } from './Reveal'

export function Datasets() {
  return (
    <section id="datasets" className="band">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-[clamp(28px,5vw,72px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <Decode text="Video Datasets, Ready Or Made To Order." className="h2" />
          <Reveal><p className="lede mt-5">Pick a curated set, or describe one. Your agent finds matching clips, cuts them to the moment and labels each one.</p></Reveal>
          <Reveal delay={.1}>
            <pre className="panel mt-7 overflow-x-auto p-5 font-mono text-[13.5px] leading-[1.75] text-[#dfe3ff]">{`glance.dataset.build(
  describe="hands kneading dough, close up",
  sources=["my-uploads", "licensed"],
  clips=2000, length="3-8s",
  labels=["action", "hand_count", "surface"]
)`}</pre>
          </Reveal>
        </div>
        <Reveal delay={.1}>
          <div className="panel overflow-x-auto">
            <table className="w-full border-collapse text-[15px]">
              <thead className="hidden sm:table-header-group"><tr className="lab">{['Dataset', 'Clips', 'Hours', 'Labels'].map((h, n) => <th key={h} className={`border-b border-line px-4 py-3.5 font-normal ${n && n < 3 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
              <tbody>
                {DATASETS.map(([name, d, labels, clips, hours], n) => (
                  <motion.tr key={name} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: n * .06 }}
                    className="grid border-b border-line py-2 last:border-0 sm:table-row sm:py-0">
                    <td className="px-4 py-1.5 align-top sm:py-4">{name}<small className="block text-[13.5px] text-mut">{d}</small></td>
                    <td className="px-4 py-1 text-right font-mono text-sm sm:py-4"><span className="lab float-left sm:hidden">Clips</span>{clips.toLocaleString('en-US')}</td>
                    <td className="px-4 py-1 text-right font-mono text-sm sm:py-4"><span className="lab float-left sm:hidden">Hours</span>{hours}</td>
                    <td className="px-4 py-1 font-mono text-[13px] text-mut max-sm:text-right sm:py-4"><span className="lab float-left sm:hidden">Labels</span>{labels}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note mt-3.5">Sample catalogue. Datasets use licensed or contributed footage only.</p>
        </Reveal>
      </div>
    </section>
  )
}

export function Memory() {
  const [q, setQ] = useState('pancake')
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const rows = MEMORY.filter(m => words.every(w => (m[0] + ' ' + m[1]).toLowerCase().includes(w)))
  return (
    <section id="memory" className="band">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-[clamp(28px,5vw,72px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <Decode text="An Agent That Remembers What It Watched." className="h2" />
          <Reveal><p className="lede mt-5">Each video becomes a memory: when it was watched, what happened, who said what. Agents search it in plain words, across sessions and tools.</p></Reveal>
          <Reveal delay={.05}><p className="lede mt-4">Private to your workspace. Forget one video or all of them at any time.</p></Reveal>
        </div>
        <Reveal delay={.1}>
          <div className="panel">
            <label htmlFor="mq" className="lab block px-5 pt-5">Search video memory</label>
            <input id="mq" type="search" value={q} onChange={e => setQ(e.target.value)} autoComplete="off"
              className="mx-5 mb-4 mt-2.5 block min-h-12 w-[calc(100%-40px)] rounded-md border border-line bg-bg px-3.5 font-mono text-base text-ink outline-none focus:border-blue" />
            <motion.div layout className="overflow-hidden">
              <AnimatePresence initial={false}>
                {rows.map(m => (
                  <motion.div key={m[0]} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3.5 border-t border-line px-5 py-3">
                    <Frame kind={m[3]} seed={m[4]} w={40} h={71} className="w-10 rounded" />
                    <div>{m[0]}<small className="block text-[13.5px] text-mut">{m[1]}</small></div>
                    <time className="whitespace-nowrap font-mono text-[12.5px] text-dim">{m[2]}</time>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!rows.length && <p className="border-t border-line px-5 py-4 text-mut">Nothing in memory matches “{q}”.</p>}
            </motion.div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
