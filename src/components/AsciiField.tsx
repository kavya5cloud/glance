import { useEffect, useRef } from 'react'
import { rng, thumb, type SceneKind } from '../lib/scenes'

const SYM = '#$%&*+=-:;<>/\\|{}()X08@B~'
const STY = Array.from({ length: 17 }, (_, k) => {
  const v = k / 16, r = (60 + v * 160) | 0, g = (78 + v * 160) | 0, b = (200 + v * 55) | 0
  return `rgba(${r},${g},${b},${Math.min(1, 0.04 + v * 1.05).toFixed(3)})`
})
const HERO: SceneKind[] = ['skate', 'aurora', 'mountain', 'dance', 'city', 'sea']

type Mode = 'hero' | 'glow-bottom' | 'glow-top'

/**
 * A field of glowing characters.
 * hero: a Reel plays inside the field as characters, with a scan line reading it.
 * glow-*: a still band that glows from one edge, for section backgrounds.
 */
export function AsciiField({ mode = 'hero', className = '' }: { mode?: Mode; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!, x = cv.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let F: any = null, si = 0, fade = 1, scan = 0, last = 0, vis = true, switchAt = 0, raf = 0

    const lumOf = (kind: SceneKind, seed: number) => {
      const t = thumb(kind, seed, (F.fc * F.cw / 2) | 0, (F.fr * F.ch / 2) | 0, false)
      const c = document.createElement('canvas'); c.width = F.fc; c.height = F.fr
      const cx = c.getContext('2d')!; cx.drawImage(t, 0, 0, F.fc, F.fr)
      const d = cx.getImageData(0, 0, F.fc, F.fr).data, L = new Float32Array(F.fc * F.fr)
      let lo = 1, hi = 0
      for (let i = 0; i < L.length; i++) { const v = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; L[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v) }
      for (let i = 0; i < L.length; i++) L[i] = Math.pow((L[i] - lo) / (hi - lo || 1), 1.4)
      return L
    }

    let lastW = 0, lastH = 0
    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight
      if (!w || !h) return
      // Phones fire resize when the URL bar shows or hides. Only width changes, or big height changes, need a redraw.
      if (w === lastW && Math.abs(h - lastH) < 160) return
      lastW = w; lastH = h
      const small = w < 760, d = Math.min(devicePixelRatio || 1, mode === 'hero' ? (small ? 1.5 : 2) : small ? 1 : 1.5)
      cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0)
      const sm = small, cw = sm ? 10 : 12, ch = Math.round(cw * 1.6)
      const cols = Math.ceil(w / cw), rows = Math.ceil(h / ch)
      const fr = Math.round(rows * (sm ? 0.3 : 0.84)), fc = Math.max(8, Math.round(fr * ch * 9 / 16 / cw))
      F = {
        w, h, sm, cw, ch, cols, rows, fr, fc,
        c0: sm ? Math.round((cols - fc) / 2) : Math.round(cols * 0.94 - fc),
        r0: sm ? Math.round(rows * 0.69) : Math.round((rows - fr) / 2 + rows * 0.05),
        sym: Array.from({ length: cols * rows }, () => SYM[(Math.random() * SYM.length) | 0]),
        n: Float32Array.from({ length: cols * rows }, () => Math.random()),
      }
      if (mode === 'hero') { F.A = lumOf(HERO[si % HERO.length], si * 31 + 7); F.B = F.A; fade = 1 }
      x.font = `${cw}px "Geist Mono", monospace`; x.textBaseline = 'top'
      draw()
    }

    const draw = () => {
      if (!F) return
      const { cols, rows, cw, ch, fc, fr, c0, r0, sm, A, B, sym, n, h } = F
      x.clearRect(0, 0, F.w, F.h)
      if (mode !== 'hero') {
        const r = rng(42)
        for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
          const y = rr * ch, ex = Math.min(c, cols - c) / cols
          const edge = mode === 'glow-bottom' ? (h - y) / h : y / h
          const v = 0.02 + r() * 0.05 + 0.5 * Math.exp(-((edge * 2.6) ** 2)) * (0.4 + r() * 0.6) + 0.2 * Math.exp(-((ex * 7) ** 2)) * (1 - edge)
          if (v < 0.05) continue
          x.fillStyle = STY[Math.min(16, (v * 16) | 0)]; x.fillText(sym[rr * cols + c], c * cw, y)
        }
        return
      }
      const gx = c0 + fc / 2, gy = r0 + fr / 2, rx = fc * 1.1, ry = fr * 0.75
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, lc = c - c0, lr = r - r0, dx = (c - gx) / rx, dy = (r - gy) / ry
        let v = (0.02 + n[i] * 0.06) * (sm ? 1 : Math.min(1, 0.35 + c / cols)) + 0.2 * Math.exp(-(dx * dx + dy * dy) * 1.4)
        if (lc >= 0 && lc < fc && lr >= 0 && lr < fr) {
          const e = Math.min(lc + 1, fc - lc, lr + 1, fr - lr), m = Math.min(1, e / 2), j = lr * fc + lc
          let L = B[j] * fade + A[j] * (1 - fade); L = 0.05 + L * 0.95
          if (e === 1) L = Math.max(L, 0.5)
          if (Math.abs(lr - scan) < 1.2) L = Math.min(1, L + 0.35)
          v = v * (1 - m) + L * m * (0.85 + n[i] * 0.15)
        }
        if (v < 0.035) continue
        x.fillStyle = STY[Math.min(16, (v * 16) | 0)]; x.fillText(sym[i], c * cw, r * ch)
      }
    }

    const tick = (ts: number) => {
      if (!vis) { last = 0; return }
      raf = requestAnimationFrame(tick)
      if (ts - last < (F?.sm ? 110 : 70) || !F) return
      last = ts
      for (let k = 0; k < F.sym.length * 0.02; k++) F.sym[(Math.random() * F.sym.length) | 0] = SYM[(Math.random() * SYM.length) | 0]
      scan = (scan + 0.45) % (F.fr + 12)
      if (!switchAt) switchAt = ts + 7000
      if (ts > switchAt) { switchAt = ts + 7000; si++; F.A = F.B; F.B = lumOf(HERO[si % HERO.length], si * 31 + 7); fade = 0 }
      if (fade < 1) fade = Math.min(1, fade + 0.06)
      draw()
    }

    const ro = new ResizeObserver(size); ro.observe(cv)
    const io = new IntersectionObserver(e => {
      const was = vis; vis = e[0].isIntersecting
      if (mode === 'hero' && vis && !was && !still) raf = requestAnimationFrame(tick)
    })
    io.observe(cv)
    if (mode === 'hero' && !still) raf = requestAnimationFrame(tick)
    document.fonts?.ready.then(() => { lastW = 0; size() })
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf) }
  }, [mode])

  const pos = mode === 'hero' ? 'inset-0 h-full' : mode === 'glow-bottom' ? 'inset-x-0 bottom-0 h-full max-h-[560px]' : 'inset-x-0 top-0 h-full max-h-[560px]'
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute w-full ${pos} ${className}`} />
}
