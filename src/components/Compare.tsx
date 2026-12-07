import { motion } from 'framer-motion'
import { Decode } from './Decode'
import { Reveal } from './Reveal'

const vp = { once: true, margin: '0px 0px -15% 0px' }

export function Compare() {
  return (
    <section className="band">
      <div className="wrap">
        <div className="text-center">
          <Decode text="Same Link. Different Answer." className="h2" />
          <Reveal><p className="lede mx-auto mt-4">What an agent can tell you about a Reel, before and after it can watch.</p></Reveal>
        </div>
        <div className="mt-12 grid gap-[18px] md:grid-cols-2">
          <Reveal>
            <div className="panel h-full p-7">
              <div className="flex items-center justify-between"><span className="lab">Without Glance</span><span className="font-mono text-xs text-dim">sees: page title</span></div>
              <p className="mt-6 font-mono text-sm text-dim">&gt; what's the recipe in instagram.com/reel/C9pK2…</p>
              <p className="mt-4 text-mut">I can't watch videos. From the link I can only see that it's an Instagram Reel. Could you describe it or paste the caption?</p>
              <div className="mt-8 grid grid-cols-6 gap-1.5 opacity-30">{Array.from({ length: 6 }, (_, n) => <div key={n} className="aspect-[9/16] rounded border border-dashed border-line2" />)}</div>
            </div>
          </Reveal>
          <Reveal delay={.1}>
            <div className="panel h-full border-[#3b4a8a] p-7 shadow-[0_0_80px_-30px_rgba(127,155,255,.5)]">
              <div className="flex items-center justify-between"><span className="lab text-ice">With Glance</span><span className="font-mono text-xs text-ice">sees: 6 frames · 4 lines · 3 texts</span></div>
              <p className="mt-6 font-mono text-sm text-dim">&gt; what's the recipe in instagram.com/reel/C9pK2…</p>
              <motion.ul className="mt-4 grid gap-1.5" initial="h" whileInView="s" viewport={vp} variants={{ h: {}, s: { transition: { staggerChildren: .14 } } }}>
                {['3-ingredient pancakes, no flour.', '1 ripe banana, 2 eggs, ½ cup oats (0:06).', 'Medium heat, two minutes a side (0:14).', 'Top with raspberries (0:24).'].map(t => (
                  <motion.li key={t} variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }}>{t}</motion.li>
                ))}
              </motion.ul>
              <div className="mt-8 grid grid-cols-6 gap-1.5">{['#e8c597', '#d99a4c', '#c98a3d', '#e3ad62', '#b3122e', '#e8c597'].map((c, n) => (
                <motion.div key={n} className="aspect-[9/16] rounded" style={{ background: `linear-gradient(180deg, ${c}, #1b1206)` }} initial={{ opacity: 0, scale: .9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={vp} transition={{ delay: .4 + n * .07 }} />
              ))}</div>
            </div>
          </Reveal>
        </div>
        <p className="note mt-4 text-center">Sample conversation.</p>
      </div>
    </section>
  )
}
