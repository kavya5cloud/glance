import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { copyText } from '../lib/hooks'

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const text = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(text).join('') : '')

export function H2({ children }: { children: ReactNode }) { return <h2 id={slugify(text(children))}>{children}</h2> }
export function H3({ children }: { children: ReactNode }) { return <h3 id={slugify(text(children))}>{children}</h3> }
export function C({ children }: { children: ReactNode }) { return <code>{children}</code> }
export function DocLink({ to, children }: { to: string; children: ReactNode }) { return <a href={`#${to}`}>{children}</a> }

/* A small highlighter for bash, JSON, TypeScript and Python samples. */
const TOKENS = /((?:^|\s)#(?![!{]).*$|\/\/.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\\n])*'|`[^`]*`)|\b(\d+(?:\.\d+)?)\b|\b(const|let|await|async|import|from|export|return|if|else|for|in|of|def|class|with|as|print|true|false|null|None|True|False|new|function|try|catch|throw)\b|(\$ |> )/gm
function highlight(code: string) {
  const out: ReactNode[] = []; let last = 0, m: RegExpExecArray | null, k = 0
  TOKENS.lastIndex = 0
  while ((m = TOKENS.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index))
    const cls = m[1] ? 'hl-c' : m[2] ? 'hl-s' : m[3] ? 'hl-n' : m[4] ? 'hl-k' : 'hl-p'
    out.push(<span key={k++} className={cls}>{m[0]}</span>)
    last = m.index + m[0].length
    if (m[0].length === 0) TOKENS.lastIndex++
  }
  out.push(code.slice(last))
  return out
}

function CopyBtn({ value }: { value: string }) {
  const [s, setS] = useState('Copy')
  return (
    <button onClick={async () => { setS((await copyText(value)) ? 'Copied' : 'Select'); setTimeout(() => setS('Copy'), 1400) }}
      className="min-h-8 rounded border border-line px-2.5 font-mono text-xs text-mut transition-colors hover:border-line2 hover:text-white">{s}</button>
  )
}

export function Code({ code, title, lang = 'bash' }: { code: string; title?: string; lang?: string }) {
  const body = code.replace(/^\n/, '').replace(/\s+$/, '')
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-[#0b0c10]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-panel2 px-4 py-2">
        <span className="font-mono text-xs uppercase tracking-[.08em] text-dim">{title ?? lang}</span>
        <CopyBtn value={body} />
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[13.5px] leading-[1.7] text-[#d6daf0]"><code>{highlight(body)}</code></pre>
    </div>
  )
}

/* Language tabs that remember the reader's choice across every block on every page. */
const LangCtx = createContext<{ lang: string; setLang: (l: string) => void }>({ lang: 'curl', setLang: () => {} })
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState(() => { try { return localStorage.getItem('glance-docs-lang') || 'curl' } catch { return 'curl' } })
  const setLang = (l: string) => { set(l); try { localStorage.setItem('glance-docs-lang', l) } catch { /* storage unavailable */ } }
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>
}
export function Tabs({ items }: { items: { label: string; code: string; lang?: string }[] }) {
  const { lang, setLang } = useContext(LangCtx)
  const cur = items.find(i => i.label === lang) ?? items[0]
  const body = cur.code.replace(/^\n/, '').replace(/\s+$/, '')
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-[#0b0c10]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-panel2 pl-2 pr-4">
        <div role="tablist" className="flex overflow-x-auto">
          {items.map(i => (
            <button key={i.label} role="tab" aria-selected={i === cur} onClick={() => setLang(i.label)}
              className={`relative min-h-10 shrink-0 px-3 font-mono text-xs uppercase tracking-[.08em] ${i === cur ? 'text-white' : 'text-dim hover:text-mut'}`}>
              {i.label}{i === cur && <span className="absolute inset-x-3 bottom-0 h-px bg-ice" />}
            </button>
          ))}
        </div>
        <CopyBtn value={body} />
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[13.5px] leading-[1.7] text-[#d6daf0]"><code>{highlight(body)}</code></pre>
    </div>
  )
}

export function Callout({ kind = 'note', title, children }: { kind?: 'note' | 'tip' | 'warn'; title?: string; children: ReactNode }) {
  const c = { note: ['border-[#2f3a66]', 'bg-[#0d1124]', 'text-blue', 'Note'], tip: ['border-[#1f5a36]', 'bg-[#0b1a12]', 'text-ok', 'Tip'], warn: ['border-[#6b4a1f]', 'bg-[#1a130a]', 'text-[#ffb38a]', 'Important'] }[kind]
  return (
    <div className={`rounded-[10px] border ${c[0]} ${c[1]} px-5 py-4 text-[15.5px] leading-[1.7]`}>
      <p className={`mb-1 font-mono text-xs uppercase tracking-[.1em] ${c[2]}`}>{title ?? c[3]}</p>
      <div className="[&>*+*]:mt-2">{children}</div>
    </div>
  )
}

export function Params({ rows, title = 'Parameters' }: { rows: [string, string, boolean | string, ReactNode][]; title?: string }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line">
      <p className="border-b border-line bg-panel2 px-4 py-2.5 font-mono text-xs uppercase tracking-[.08em] text-dim">{title}</p>
      <div className="divide-y divide-line">
        {rows.map(([name, type, req, desc]) => (
          <div key={name} className="grid gap-1.5 px-4 py-3.5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:gap-5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <code className="!border-0 !bg-transparent !p-0 font-mono text-[14px] text-white">{name}</code>
              <span className="font-mono text-xs text-dim">{type}</span>
              {req === true && <span className="font-mono text-[11px] uppercase tracking-[.08em] text-[#ffb38a]">required</span>}
              {typeof req === 'string' && (/(^or | or )/.test(req)
                ? <span className="font-mono text-[11px] text-[#ffb38a]">required: {req.startsWith('or ') ? `this ${req}` : req}</span>
                : <span className="font-mono text-[11px] text-dim">default {req}</span>)}
            </div>
            <div className="text-[15px] leading-[1.65] text-[#c9ccd5] [&_code]:text-[.85em]">{desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-[10px] border border-line">
      <table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
    </div>
  )
}

export function Endpoint({ method, path, children }: { method: 'GET' | 'POST' | 'DELETE' | 'PATCH'; path: string; children?: ReactNode }) {
  const col = { GET: 'text-ok border-[#1f5a36]', POST: 'text-ice border-[#2f4a66]', DELETE: 'text-[#ff8a8a] border-[#6b2f2f]', PATCH: 'text-[#ffb38a] border-[#6b4a1f]' }[method]
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-panel px-4 py-3">
      <span className={`rounded-[3px] border px-2 py-0.5 font-mono text-xs font-medium ${col}`}>{method}</span>
      <code className="!border-0 !bg-transparent !p-0 font-mono text-[14.5px] text-white">{path}</code>
      {children && <span className="text-[14px] text-mut">{children}</span>}
    </div>
  )
}

export function Steps({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-6 [counter-reset:step] [&>section]:relative [&>section]:pl-12 [&>section]:[counter-increment:step] [&>section]:before:absolute [&>section]:before:left-0 [&>section]:before:top-0 [&>section]:before:grid [&>section]:before:size-8 [&>section]:before:place-items-center [&>section]:before:rounded-full [&>section]:before:border [&>section]:before:border-line2 [&>section]:before:font-mono [&>section]:before:text-[13px] [&>section]:before:text-white [&>section]:before:content-[counter(step)] [&>section>*+*]:mt-3">{children}</div>
}
export function Step({ title, children }: { title: string; children: ReactNode }) {
  return <section><h3 id={slugify(title)} className="!mt-0 !text-[18px] leading-8">{title}</h3>{children}</section>
}

export function Cards({ items }: { items: { to: string; title: string; desc: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(i => (
        <a key={i.to} href={`#${i.to}`} className="group panel block p-5 !no-underline transition-colors hover:border-line2">
          <span className="flex items-center justify-between text-[17px] text-white">{i.title}<span className="font-mono text-mut transition-transform group-hover:translate-x-1">›</span></span>
          <span className="mt-1 block text-[14.5px] leading-[1.6] text-mut">{i.desc}</span>
        </a>
      ))}
    </div>
  )
}

/** Keeps the browser tab title in step with the current page. */
export function useTitle(t: string) { useEffect(() => { document.title = `${t} · Glance docs` }, [t]) }
