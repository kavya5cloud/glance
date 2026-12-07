import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { docs, link } from '../lib/links'
import { Wordmark } from './Logo'

export function Nav({ root = '', current = 'home' }: { root?: string; current?: 'home' | 'docs' }) {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useMotionValueEvent(scrollY, 'change', v => setScrolled(v > 24))
  const links: [string, string][] = [
    ['How it works', link(root, '#how')], ['Use cases', link(root, '#uses')], ['Datasets', link(root, '#datasets')],
    ['Memory', link(root, '#memory')], ['Docs', docs(root)], ['Pricing', link(root, '#pricing')],
  ]

  return (
    <nav className="sticky top-0 z-50 px-[max(2.5vw,12px)] pt-3.5">
      <motion.div
        animate={{ backgroundColor: scrolled || current === 'docs' ? 'rgba(14,15,19,.86)' : 'rgba(14,15,19,.35)' }}
        className="mx-auto flex max-w-[1320px] items-center gap-6 rounded-[10px] border border-line py-2.5 pl-5 pr-2.5 backdrop-blur-xl"
      >
        <a href={link(root, '#top')} aria-label="Glance home" className="flex items-baseline gap-2">
          <Wordmark className="text-[26px]" />
          {current === 'docs' && <span className="font-mono text-xs uppercase tracking-[.12em] text-dim">Docs</span>}
        </a>
        <div className="mx-auto hidden gap-7 font-mono text-[13px] uppercase tracking-[.06em] text-[#c9ccd5] lg:flex">
          {links.map(([l, h]) => (
            <a key={l} href={h} aria-current={current === 'docs' && l === 'Docs' ? 'page' : undefined}
              className={`transition-colors hover:text-white ${current === 'docs' && l === 'Docs' ? 'text-white' : ''}`}>{l}</a>
          ))}
        </div>
        <div className="ml-auto flex gap-2.5 lg:ml-0">
          <a className="btn btn-ghost hidden sm:inline-flex" href={link(root, '#pricing')}>Book a demo</a>
          <a className="btn" href={docs(root, 'authentication')}>Get API key <span aria-hidden>›</span></a>
          <button className="btn btn-ghost !px-3 lg:!hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(o => !o)}>
            <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.5">{open ? <path d="M4 4l10 10M14 4L4 14" /> : <path d="M2 5h14M2 9h14M2 13h14" />}</svg>
          </button>
        </div>
      </motion.div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-2 grid max-w-[1320px] rounded-[10px] border border-line bg-panel/95 p-2 font-mono text-sm uppercase tracking-[.06em] backdrop-blur-xl lg:hidden"
          >
            {links.map(([l, h]) => <a key={l} href={h} onClick={() => setOpen(false)} className="rounded px-3 py-3 hover:bg-white/5">{l}</a>)}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
