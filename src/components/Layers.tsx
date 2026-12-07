import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import { LAYERS } from '../lib/data'
import { useMedia } from '../lib/hooks'
import { Decode } from './Decode'
import { Reveal } from './Reveal'
import { docs } from '../lib/links'

const FC = ['#e8c597', '#7fb4e3', '#9bcf7a', '#3a2c62', '#ff7a59', '#43c0de', '#f6b26b', '#cdbfa8', '#5f9a48']
const NP: [number, number][] = [[30, 40], [80, 22], [150, 36], [110, 80], [46, 120], [170, 110], [96, 150], [160, 170], [30, 176]]
const NE: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [2, 5], [4, 6], [5, 7], [6, 7], [4, 8], [0, 3]]
const TR = [['0:01', 'three ingredients'], ['0:06', 'one banana, two eggs'], ['0:14', 'two minutes a side'], ['0:27', 'save this for sunday']]
const mono = { fontFamily: 'Geist Mono, monospace' }

function Plate({ ty, y, children }: { ty: number; y?: MotionValue<number>; children: ReactNode }) {
  return (
    <motion.g style={y ? { y } : undefined}>
      <polygon points={`87,${ty + 100} 260,${ty + 200} 260,${ty + 214} 87,${ty + 114}`} fill="#08090c" stroke="#262935" />
      <polygon points={`260,${ty + 200} 433,${ty + 100} 433,${ty + 114} 260,${ty + 214}`} fill="#0d0e13" stroke="#262935" />
      <g transform={`matrix(.866,.5,-.866,.5,260,${ty})`}>
        <rect width="200" height="200" fill="url(#pg)" stroke="#3a3e50" />
        {children}
      </g>
    </motion.g>
  )
}

function Stack({ p }: { p: MotionValue<number> }) {
  const y3 = useTransform(p, [0, .3], [138, 0])
  const y1 = useTransform(p, [0, .3], [-138, 0])
  const draw = useTransform(p, [.6, .8], [0, 1])
  return (
    <svg viewBox="0 0 520 560" className="mx-auto block h-auto w-full max-w-[520px]" role="img" aria-label="Three stacked layers: frames at the bottom, words in the middle, memory on top">
      <defs>
        <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#171922" /><stop offset="1" stopColor="#0b0c10" /></linearGradient>
      </defs>
      <Plate ty={322} y={y1}>
        {FC.map((c, k) => <rect key={k} x={10 + (k % 3) * 62} y={10 + ((k / 3) | 0) * 62} width="56" height="56" rx="3" fill={c} opacity=".85" />)}
      </Plate>
      <Plate ty={184}>
        {TR.map(([t, s], k) => (
          <g key={t}><text x="14" y={36 + k * 24} fontSize="11" fill="#5d6170" style={mono}>{t}</text><text x="52" y={36 + k * 24} fontSize="11" fill="#dfe3ff" style={mono}>{s}</text></g>
        ))}
        <rect x="14" y="142" width="86" height="20" rx="2" fill="none" stroke="#a9dcff" /><text x="22" y="156" fontSize="10" fill="#a9dcff" style={mono}>NO FLOUR</text>
        <rect x="108" y="142" width="76" height="20" rx="2" fill="none" stroke="#a9dcff" /><text x="116" y="156" fontSize="10" fill="#a9dcff" style={mono}>3 ITEMS</text>
      </Plate>
      <Plate ty={46} y={y3}>
        <g>
          {/* A soft halo drawn as a wide faint stroke: a blur filter here re-rasterises on every scroll frame. */}
          {NE.map(([a, b], k) => (
            <motion.line key={`h${k}`} x1={NP[a][0]} y1={NP[a][1]} x2={NP[b][0]} y2={NP[b][1]} stroke="#7f9bff" strokeOpacity=".22" strokeWidth="6" strokeLinecap="round" style={{ pathLength: draw }} />
          ))}
          {NE.map(([a, b], k) => (
            <motion.line key={k} x1={NP[a][0]} y1={NP[a][1]} x2={NP[b][0]} y2={NP[b][1]} stroke="#7f9bff" strokeWidth="1.4" style={{ pathLength: draw }} />
          ))}
          {NP.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === 3 ? 7 : 4.5} fill={k === 3 ? '#a9dcff' : '#dfe6ff'} />)}
        </g>
      </Plate>
    </svg>
  )
}

function Callout({ l, side, o }: { l: typeof LAYERS[number]; side?: 'l' | 'r'; o: MotionValue<number> }) {
  const x = useTransform(o, [0, 1], [side === 'l' ? -24 : 24, 0])
  return (
    <motion.div style={{ opacity: o, x }} className="panel relative p-6">
      <div className="mb-4 flex items-center justify-between gap-3"><span className="tag">Layer {l.n}</span><span className="font-mono text-[17px]">{l.name}</span></div>
      <p>{l.line}</p>
      <p className="mt-2.5 font-mono text-[13.5px] leading-[1.7] text-mut">{l.more}</p>
      {side && <span className={`absolute top-1/2 w-6 border-t border-line2 ${side === 'l' ? '-right-[25px]' : '-left-[25px]'}`}><i className={`absolute -top-[3.5px] size-[6px] rounded-full bg-white ${side === 'l' ? '-right-1' : '-left-1'}`} /></span>}
    </motion.div>
  )
}

export function Layers() {
  const wide = useMedia('(min-width: 1024px)')
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const one = useMotionValue(1)
  const o1 = useTransform(p, [.28, .42], [0, 1]), o2 = useTransform(p, [.42, .56], [0, 1]), o3 = useTransform(p, [.56, .7], [0, 1])

  const head = (
    <div className="text-center">
      <Decode text="Three Layers From Every Link." className="h2" />
      <p className="lede mx-auto mt-4">What a video becomes once your agent has watched it.</p>
      <a href={docs('', 'how-it-works')} className="mt-3 inline-block font-mono text-[13px] uppercase tracking-[.06em] text-mut hover:text-white">How the pipeline works ›</a>
    </div>
  )

  if (!wide) return (
    <section id="how" className="band">
      <div className="wrap">
        {head}
        <Reveal className="mt-10"><Stack p={one} /></Reveal>
        <div className="mt-8 grid gap-4">{LAYERS.map((l, n) => <Reveal key={l.n} delay={n * .08}><Callout l={l} o={one} /></Reveal>)}</div>
      </div>
    </section>
  )

  return (
    <section id="how" ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center px-[max(4vw,16px)] pt-16">
        <div className="wrap w-full">
          {head}
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-6">
            <div className="grid gap-[clamp(60px,10vh,140px)]"><Callout l={LAYERS[2]} side="l" o={o3} /><Callout l={LAYERS[0]} side="l" o={o1} /></div>
            <div className="max-h-[60vh] [&>svg]:max-h-[60vh]"><Stack p={p} /></div>
            <div><Callout l={LAYERS[1]} side="r" o={o2} /></div>
          </div>
        </div>
      </div>
    </section>
  )
}
