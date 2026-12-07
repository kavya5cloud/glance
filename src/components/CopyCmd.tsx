import { useState } from 'react'
import { copyText } from '../lib/hooks'

export function CopyCmd({ cmd }: { cmd: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'no'>('idle')
  return (
    <span className="inline-flex min-h-11 items-center gap-3.5 rounded border border-line bg-panel/80 pl-4 pr-1.5 font-mono text-[14.5px] backdrop-blur">
      <span className="overflow-hidden text-ellipsis whitespace-nowrap">{cmd}</span>
      <button
        className="min-h-9 min-w-14 rounded font-mono text-xs tracking-[.06em] text-mut transition-colors hover:text-white"
        aria-label={`Copy ${cmd}`}
        onClick={async () => { setState((await copyText(cmd)) ? 'ok' : 'no'); setTimeout(() => setState('idle'), 1400) }}
      >{state === 'ok' ? 'COPIED' : state === 'no' ? 'SELECT' : 'COPY'}</button>
    </span>
  )
}
