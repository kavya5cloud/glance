import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { Logo } from './Logo'

const LINKS = [['How it works', '#how'], ['Use cases', '#uses'], ['Datasets', '#datasets'], ['Memory', '#memory'], ['Docs', '#setup'], ['Pricing', '#pricing']]

export function Nav() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useMotionValueEvent(scrollY, 'change', v => setScrolled(v > 24))

  return (
    <nav className="sticky top-0 z-50 px-[max(2.5vw,12px)] pt-3.5">
      <motion.div
        animate={{ backgroundColor: scrolled ? 'rgba(14,15,19,.82)' : 'rgba(14,15,19,.35)' }}
        className="mx-auto flex max-w-[1320px] items-center gap-6 rounded-[10px] border border-line py-2.5 pl-5 pr-2.5 backdrop-blur-xl"
      >
        <a href="#top" className="flex items-center gap-2.5 text-[19px] tracking-tight" aria-label="Glance home"><Logo />Glance</a>
        <div className="mx-auto hidden gap-7 font-mono text-[13px] uppercase tracking-[.06em] text-[#c9ccd5] lg:flex">
          {LINKS.map(([l, h]) => <a key={h} href={h} className="transition-colors hover:text-white">{l}</a>)}
        </div>
        <div className="ml-auto flex gap-2.5 lg:ml-0">
          <a className="btn btn-ghost hidden sm:inline-flex" href="#pricing">Book a demo</a>
          <a className="btn" href="#setup">Get API key <span aria-hidden>›</span></a>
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
            {LINKS.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="rounded px-3 py-3 hover:bg-white/5">{l}</a>)}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
