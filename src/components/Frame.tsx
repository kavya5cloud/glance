import { useEffect, useRef } from 'react'
import { paint, type SceneKind } from '../lib/scenes'

/** A painted video frame on a canvas. */
export function Frame({ kind, seed, ui = false, w = 90, h = 160, className = '' }: { kind: SceneKind; seed: number; ui?: boolean; w?: number; h?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { paint(ref.current, kind, seed, ui) }, [kind, seed, ui])
  return <canvas ref={ref} width={w} height={h} className={className} aria-hidden="true" />
}
