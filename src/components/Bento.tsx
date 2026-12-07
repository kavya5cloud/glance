import { motion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'
import { AsciiField } from './AsciiField'
import { Decode } from './Decode'
import { Wordmark } from './Logo'
import { Reveal } from './Reveal'

const vp = { once: true, margin: '0px 0px -15% 0px' }
// framer-motion 11 types reject pathLength in variants under TS 5.6; the value is valid at runtime.
const DRAW = { h: { pathLength: 0 }, s: { pathLength: 1 } } as unknown as Variants
const mono = { fontFamily: 'Geist Mono, monospace' }

function Card({ title, body, children, wide = false, delay = 0 }: { title: string; body: string; children: ReactNode; wide?: boolean; delay?: number }) {
  return (
    <Reveal delay={delay} className={wide ? 'md:col-span-3' : 'md:col-span-2'}>
      <div className="panel grid h-full content-start gap-2.5 bg-[linear-gradient(180deg,rgba(20,21,27,.92),rgba(10,11,14,.94))] p-7">
        <h3 className="text-[clamp(22px,2.2vw,30px)] leading-tight tracking-tight">{title}</h3>
        <p className="text-mut">{body}</p>
        <div className="relative mt-4 min-h-[210px] overflow-hidden rounded-lg border border-line bg-bg/70">{children}</div>
      </div>
    </Reveal>
  )
}

function Result() {
  const rows = [['keyframes', '6 frames'], ['transcript', '4 lines · English'], ['on-screen text', '3 items'], ['summary', '41 words']]
  return (
    <dl className="m-0 text-[14.5px]">
      <div className="flex justify-between px-4.5 px-[18px] py-3 font-mono text-[13px] text-ok"><span>● glance_watch_c9pk2.json</span><span className="text-dim">0:32</span></div>
      {rows.map(([k, v], n) => (
        <motion.div key={k} className="flex justify-between gap-4 border-t border-line px-[18px] py-3" initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={vp} transition={{ delay: .2 + n * .12 }}>
          <dt className="text-dim">{k}</dt><dd className="m-0 text-right">{v}</dd>
        </motion.div>
      ))}
      <div className="flex justify-between border-t border-line px-[18px] py-3"><dt className="text-dim">status</dt><dd className="m-0"><span className="rounded-[3px] border border-[#1f6b3a] bg-[#0d2416] px-2.5 py-0.5 font-mono text-xs text-ok">ok</span></dd></div>
    </dl>
  )
}

function Timeline() {
  const X = (p: number) => 24 + p * 472
  return (
    <svg viewBox="0 0 520 220" className="absolute inset-0 size-full">
      <text x="24" y="40" fontSize="13" fill="#dfe3ff" style={mono}>{'> how long does each side cook?'}</text>
      <line x1="24" y1="130" x2="496" y2="130" stroke="#23252e" strokeWidth="6" strokeLinecap="round" />
      {[0, .19, .84].map(p => <line key={p} x1={X(p)} y1="122" x2={X(p)} y2="138" stroke="#5d6170" strokeWidth="2" />)}
      <motion.line x1="24" y1="130" y2="130" stroke="#7f9bff" strokeWidth="6" strokeLinecap="round" initial={{ x2: 24 }} whileInView={{ x2: X(.44) }} viewport={vp} transition={{ duration: 1.4, ease: 'easeInOut' }} />
      <motion.g initial={{ opacity: 0, scale: .5 }} whileInView={{ opacity: 1, scale: 1 }} viewport={vp} transition={{ delay: 1.3 }} style={{ originX: `${X(.44)}px`, originY: '130px' }}>
        <circle cx={X(.44)} cy="130" r="9" fill="none" stroke="#3ecf6e" strokeWidth="2" /><circle cx={X(.44)} cy="130" r="3.5" fill="#3ecf6e" />
        <text x={X(.44)} y="100" fontSize="12" fill="#c5f5d4" textAnchor="middle" style={mono}>0:14 · spoken + shown</text>
      </motion.g>
      <text x="24" y="162" fontSize="11" fill="#9095a3" style={mono}>0:00</text><text x="496" y="162" fontSize="11" fill="#9095a3" textAnchor="end" style={mono}>0:32</text>
      {[['Spoken', '#7f9bff', 24], ['Shown', '#a9dcff', 128], ['Both', '#3ecf6e', 226]].map(([l, c, x]) => (
        <g key={l as string}><rect x={x as number} y="182" width="90" height="26" rx="4" fill="none" stroke="#23252e" /><circle cx={(x as number) + 14} cy="195" r="3.5" fill={c as string} /><text x={(x as number) + 24} y="199" fontSize="11" fill="#cfd3dc" style={mono}>{l}</text></g>
      ))}
    </svg>
  )
}

function Orbit() {
  const names: [string, number][] = [['Claude', -90], ['ChatGPT', -18], ['Cursor', 54], ['Gemini', 126], ['MCP', 198]]
  return (
    <div className="absolute inset-0 grid place-items-center">
      <svg viewBox="0 0 320 220" className="absolute inset-0 size-full">
        <circle cx="160" cy="110" r="76" fill="none" stroke="#23252e" />
        <motion.circle cx="160" cy="110" r="46" fill="none" stroke="#2e3140" strokeDasharray="2 5" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 40, ease: 'linear' }} style={{ originX: '160px', originY: '110px' }} />
        {names.map(([l, a], n) => {
          const x = 160 + 76 * Math.cos(a * Math.PI / 180), y = 110 + 76 * Math.sin(a * Math.PI / 180)
          return (
            <motion.g key={l} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={vp} transition={{ delay: .2 + n * .12 }}>
              <circle cx={x} cy={y} r="5" fill="#0c0d11" stroke="#7f9bff" strokeWidth="1.5" />
              <text x={x + (x < 150 ? -10 : x > 170 ? 10 : 0)} y={y + (y < 60 ? -12 : y > 160 ? 20 : 4)} fontSize="11" fill="#cfd3dc" textAnchor={x < 150 ? 'end' : x > 170 ? 'start' : 'middle'} style={mono}>{l}</text>
            </motion.g>
          )
        })}
      </svg>
      <div className="relative grid h-11 place-items-center rounded-[10px] border border-line2 bg-panel2 px-3 text-white"><Wordmark className="text-[18px]" /></div>
    </div>
  )
}

function Graph() {
  const N: [number, number, string][] = [[60, 60, 'pancakes'], [160, 40, 'recipe'], [250, 72, 'banana'], [120, 130, 'vegan'], [210, 150, 'breakfast'], [60, 178, 'oats']]
  const E: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [3, 5], [0, 5], [2, 4]]
  return (
    <svg viewBox="0 0 320 220" className="absolute inset-0 size-full">
      {E.map(([a, b], n) => (
        <motion.path key={n} d={`M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}`} stroke={a === 0 || b === 0 ? '#7f9bff' : '#2e3140'} strokeWidth="1.3"
          variants={DRAW} initial="h" whileInView="s" viewport={vp} transition={{ duration: .8, delay: n * .08 }} />
      ))}
      {N.map(([x, y, l], k) => (
        <g key={l}><circle cx={x} cy={y} r={k ? 4 : 7} fill={k ? '#dfe6ff' : '#a9dcff'} /><text x={x + (k ? 9 : 12)} y={y + 4} fontSize="11" fill={k ? '#9095a3' : '#fff'} style={mono}>{l}</text></g>
      ))}
    </svg>
  )
}

function Bars() {
  const B = [22, 30, 28, 41, 47, 52, 61, 70]
  return (
    <svg viewBox="0 0 320 220" className="absolute inset-0 size-full">
      {B.map((v, k) => (
        <motion.rect key={k} x={26 + k * 36} width="24" rx="2" fill={k === B.length - 1 ? '#a9dcff' : '#2a3050'}
          initial={{ y: 186, height: 0 }} whileInView={{ y: 186 - v * 2, height: v * 2 }} viewport={vp} transition={{ duration: .6, delay: k * .07, ease: 'easeOut' }} />
      ))}
      <line x1="20" y1="186" x2="304" y2="186" stroke="#23252e" />
      <text x="26" y="206" fontSize="11" fill="#9095a3" style={mono}>wk 1</text><text x="304" y="206" fontSize="11" fill="#9095a3" textAnchor="end" style={mono}>wk 8</text>
      <text x="278" y="38" fontSize="12" fill="#fff" textAnchor="end" style={mono}>7,000 clips</text>
    </svg>
  )
}

export function Bento() {
  return (
    <section className="band overflow-hidden">
      <AsciiField mode="glow-bottom" />
      <div className="wrap relative">
        <div className="text-center"><Decode text="Built For How Agents See." className="h2" /></div>
        <div className="mt-14 grid gap-[18px] md:grid-cols-6">
          <Card wide title="One small result" body="Frames, words and a summary in one reply that fits any context window."><Result /></Card>
          <Card wide delay={.08} title="Answers point to the second" body="Ask in plain words. Glance finds the moment by what was said, what was shown or both."><Timeline /></Card>
          <Card title="Works with your agent" body="An MCP server, a ChatGPT app and a REST API."><Orbit /></Card>
          <Card delay={.08} title="Memory that links" body="Videos connect through what they share."><Graph /></Card>
          <Card delay={.16} title="Datasets that grow" body="Every labelled clip adds to a versioned set."><Bars /></Card>
        </div>
        <p className="note mt-4 text-center">Illustrative figures.</p>
      </div>
    </section>
  )
}
