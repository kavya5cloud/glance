import { useEffect, useState } from 'react'

export function useMedia(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q), on = () => setM(mq.matches)
    on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}


export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch { return false }
}
