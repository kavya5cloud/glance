import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Footer } from '../components/Closing'
import { Nav } from '../components/Nav'
import { PAGES } from './registry'
import { GROUPS } from './types'
import { LangProvider, useTitle } from './ui'

const ROOT = '../'
const current = () => {
  const h = decodeURIComponent(location.hash.slice(1))
  return PAGES.find(p => p.slug === h) ? h : PAGES[0].slug
}

function Sidebar({ slug, onPick }: { slug: string; onPick?: () => void }) {
  const [q, setQ] = useState('')
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hits = PAGES.filter(p => words.every(w => `${p.title} ${p.summary} ${p.group} ${p.keywords ?? ''}`.toLowerCase().includes(w)))
  return (
    <div>
      <label htmlFor="docq" className="sr-only">Search the docs</label>
      <input id="docq" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search docs" autoComplete="off"
        className="mb-5 block min-h-11 w-full rounded-md border border-line bg-bg px-3 font-mono text-[15px] text-ink outline-none placeholder:text-dim focus:border-blue" />
      {GROUPS.map(g => {
        const ps = hits.filter(p => p.group === g)
        if (!ps.length) return null
        return (
          <div key={g} className="mb-6">
            <p className="lab mb-2 px-3">{g}</p>
            <ul className="grid gap-0.5">
              {ps.map(p => (
                <li key={p.slug}>
                  <a href={`#${p.slug}`} onClick={onPick} aria-current={p.slug === slug ? 'page' : undefined}
                    className={`relative block rounded-md px-3 py-1.5 text-[14.5px] transition-colors ${p.slug === slug ? 'bg-panel2 text-white' : 'text-mut hover:bg-white/[.03] hover:text-white'}`}>
                    {p.slug === slug && <motion.span layoutId="doc-active" className="absolute inset-y-1.5 left-0 w-0.5 bg-ice" />}
                    {p.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      {!hits.length && <p className="px-3 text-[14.5px] text-mut">No page matches “{q}”.</p>}
    </div>
  )
}

function Toc({ deps }: { deps: string }) {
  const [items, setItems] = useState<{ id: string; text: string; lvl: number }[]>([])
  const [active, setActive] = useState('')
  useEffect(() => {
    // Wait for the page transition to swap the article in before reading its headings.
    let io: IntersectionObserver | undefined
    const t = setTimeout(() => {
      const hs = [...document.querySelectorAll<HTMLElement>('article .doc h2')].filter(h => h.id)
      setItems(hs.map(h => ({ id: h.id, text: h.textContent ?? '', lvl: 2 })))
      io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) setActive(e.target.id) }, { rootMargin: '-90px 0px -70% 0px' })
      hs.forEach(h => io!.observe(h))
    }, 450)
    return () => { clearTimeout(t); io?.disconnect() }
  }, [deps])
  if (items.length < 2) return null
  return (
    <nav aria-label="On this page">
      <p className="lab mb-3">On this page</p>
      <ul className="grid gap-1.5 border-l border-line">
        {items.map(i => (
          <li key={i.id}>
            <button onClick={() => document.getElementById(i.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className={`-ml-px block border-l py-0.5 text-left text-[13.5px] leading-snug transition-colors ${i.lvl === 3 ? 'pl-6' : 'pl-3'} ${active === i.id ? 'border-ice text-white' : 'border-transparent text-dim hover:text-mut'}`}>
              {i.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function DocsApp() {
  const [slug, setSlug] = useState(current)
  const [menu, setMenu] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const on = () => { setSlug(current()); setMenu(false); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on)
  }, [])
  const i = useMemo(() => PAGES.findIndex(p => p.slug === slug), [slug])
  const page = PAGES[i], prev = PAGES[i - 1], next = PAGES[i + 1]
  useTitle(page.title)

  return (
    <LangProvider>
      <Nav root={ROOT} current="docs" />
      <div ref={top} className="mx-auto grid max-w-[1400px] gap-10 px-[max(3vw,16px)] pb-24 pt-8 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_210px]">
        <aside className="hidden lg:block">
          <div className="sticky top-[92px] max-h-[calc(100vh-110px)] overflow-y-auto pb-8 pr-2"><Sidebar slug={slug} /></div>
        </aside>

        <div className="lg:hidden">
          <button onClick={() => setMenu(m => !m)} aria-expanded={menu}
            className="flex min-h-12 w-full items-center justify-between rounded-lg border border-line bg-panel px-4 text-left">
            <span><span className="lab mr-3">{page.group}</span>{page.title}</span>
            <span className="font-mono text-mut">{menu ? '×' : '☰'}</span>
          </button>
          <AnimatePresence>
            {menu && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 rounded-lg border border-line bg-panel p-4"><Sidebar slug={slug} onPick={() => setMenu(false)} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <article className="min-w-0 max-w-[780px]">
          <AnimatePresence mode="wait">
            <motion.div key={slug} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: .12 } }} transition={{ duration: .3 }}>
              <p className="lab">{page.group}</p>
              <h1 className="mt-3 text-[clamp(34px,4.2vw,50px)]">{page.title}</h1>
              <p className="mt-4 text-[18px] leading-relaxed text-mut">{page.summary}</p>
              <div className="doc mt-10"><page.Body /></div>
              <div className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
                {prev ? <a href={`#${prev.slug}`} className="panel block p-5 transition-colors hover:border-line2"><span className="lab">‹ Previous</span><span className="mt-1.5 block text-[17px]">{prev.title}</span></a> : <span />}
                {next && <a href={`#${next.slug}`} className="panel block p-5 text-right transition-colors hover:border-line2"><span className="lab">Next ›</span><span className="mt-1.5 block text-[17px]">{next.title}</span></a>}
              </div>
            </motion.div>
          </AnimatePresence>
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-[92px]"><Toc deps={slug} /></div>
        </aside>
      </div>
      <Footer root={ROOT} />
    </LangProvider>
  )
}
