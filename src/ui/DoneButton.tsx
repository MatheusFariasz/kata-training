import { useState, type CSSProperties, type PointerEvent } from 'react'

export type DoneVariant = 'normal' | 'warm' | 'wait' | 'next' | 'record'

/** O "Feito": grande, enche de água conforme as séries feitas (FR-025) e faz uma onda no toque. */
export function DoneButton({ label, level, variant = 'normal', onTap }: { label: string; level: number; variant?: DoneVariant; onTap: () => void }) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([])
  const [down, setDown] = useState(false)

  const ripple = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const id = Date.now() + Math.random()
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left, y: e.clientY - r.top }])
    setTimeout(() => setRipples((rs) => rs.filter((x) => x.id !== id)), 700)
  }

  const cls = ['go', variant === 'warm' && 'warm', variant === 'wait' && 'wait', variant === 'next' && 'okb', variant === 'record' && 'prgo', down && 'down']
    .filter(Boolean)
    .join(' ')
  return (
    <button
      type="button"
      className={cls}
      style={{ '--lv': Math.max(0, Math.min(1, level)).toFixed(3) } as CSSProperties}
      onPointerDown={(e) => {
        setDown(true)
        if (variant !== 'next') ripple(e)
      }}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onTap}
    >
      <span className="wv" aria-hidden="true" />
      {ripples.map((r) => (
        <span key={r.id} className="rip" style={{ left: r.x, top: r.y }} aria-hidden="true" />
      ))}
      <span className="gt">{label}</span>
    </button>
  )
}
