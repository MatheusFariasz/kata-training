import { useEffect, useRef, type ReactNode } from 'react'

const HOLD_MS = 420
const REPEAT_MS = 110

/** − valor +: um toque é um passo, segurar acelera; tocar no número abre a edição (FR-024). */
export function TuneRow({
  kind,
  value,
  unit,
  what,
  onStep,
  onEdit,
  children,
}: {
  kind: 'w' | 'r'
  value: string
  unit: string
  /** "2,5 kg" ou "1 repetição", para os rótulos "Menos …" e "Mais …". */
  what: string
  onStep: (dir: 1 | -1) => void
  onEdit: () => void
  children?: ReactNode
}) {
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const rep = useRef<ReturnType<typeof setInterval>>(undefined)
  const held = useRef(false)
  const step = useRef(onStep)
  step.current = onStep

  const stop = () => {
    clearTimeout(hold.current)
    clearInterval(rep.current)
  }
  useEffect(() => stop, [])

  const btn = (dir: 1 | -1, label: string, sign: string) => (
    <button
      type="button"
      className="tb"
      aria-label={`${label} ${what}`}
      onPointerDown={() => {
        held.current = false
        hold.current = setTimeout(() => {
          held.current = true
          step.current(dir)
          rep.current = setInterval(() => step.current(dir), REPEAT_MS)
        }, HOLD_MS)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={() => {
        if (!held.current) step.current(dir)
        held.current = false
      }}
    >
      {sign}
    </button>
  )

  return (
    <div>
      <div className={`tune ${kind}`}>
        {btn(-1, 'Menos', '−')}
        <button type="button" className="tv" aria-label={`Digitar ${value} ${unit}`} onClick={onEdit}>
          <span className="n">{value}</span>{' '}
          <small>{unit}</small>
        </button>
        {btn(1, 'Mais', '+')}
      </div>
      {children}
    </div>
  )
}
