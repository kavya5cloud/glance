import { useEffect, useRef } from 'react'
import { paint, type SceneKind } from '../lib/scenes'

/** A painted video frame on a canvas. Paints only once it is near the screen and actually displayed. */
export function Frame({ kind, seed, ui = false, w = 90, h = 160, className = '' }: { kind: SceneKind; seed: number; ui?: boolean; w?: number; h?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || !cv.offsetParent) return
      paint(cv, kind, seed, ui)
      io.disconnect()
    }, { rootMargin: '400px 0px' })
    io.observe(cv)
    return () => io.disconnect()
  }, [kind, seed, ui])
  return <canvas ref={ref} width={w} height={h} className={className} aria-hidden="true" />
}
