import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useMedia } from '../lib/hooks'

const GLYPHS = '#$%&*+=<>/\\|{}X08@'

/** Headline that resolves out of random glyphs, letter by letter, when it scrolls into view. */
export function Decode({ text, as: Tag = 'h2', className = '', delay = 0 }: { text: string; as?: 'h1' | 'h2' | 'h3'; className?: string; delay?: number }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  // On phones the scramble reads as broken text, so headings simply fade in there.
  const reduce = useReducedMotion() || !useMedia('(min-width: 760px)')
  const [out, setOut] = useState<string[] | null>(null)

  useEffect(() => {
    if (!inView || reduce) return
    const chars = [...text], n = chars.length
    const settle = chars.map((_, i) => delay + 120 + (i / n) * 700 + Math.random() * 380)
    const t0 = performance.now(); let raf = 0
    const tick = (now: number) => {
      const t = now - t0; let done = true
      const next = chars.map((ch, i) => {
        if (ch === ' ' || t >= settle[i]) return ch
        done = false
        return t < settle[i] - 420 ? '\0' : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      })
      setOut(next)
      if (!done) raf = requestAnimationFrame(tick); else setOut(null)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduce, text, delay])

  const hidden = !inView && !reduce
  const shown = out ?? [...text]
  if (reduce) return (
    <Tag ref={ref} className={className}>
      <motion.span className="block" initial={{ opacity: 0, y: 8 }} animate={inView ? { opacity: 1, y: 0 } : undefined} transition={{ duration: .5, delay: delay / 1000 }}>{text}</motion.span>
    </Tag>
  )
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true" style={hidden ? { visibility: 'hidden' } : undefined}>
        {shown.map((c, i) =>
          c === '\0' ? <span key={i} style={{ color: 'transparent' }}>{text[i]}</span>
            : c !== text[i] ? <span key={i} className="text-blue">{c}</span>
              : <span key={i}>{c}</span>,
        )}
      </span>
    </Tag>
  )
}
