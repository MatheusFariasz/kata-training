import { useEffect, useRef, useState, type ReactNode } from 'react'
import { say } from '../../ui/announce'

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

  // Anuncia o valor que resulta do toque; segurando, só o final (FR-022).
  const dirty = useRef(false)
  const [holding, setHolding] = useState(false)
  useEffect(() => {
    if (!dirty.current || holding) return
    dirty.current = false
    say(`${value} ${unit}`)
  }, [value, unit, holding])

  const move = (dir: 1 | -1) => {
    dirty.current = true
    step.current(dir)
  }
  const stop = () => {
    clearTimeout(hold.current)
    clearInterval(rep.current)
    setHolding(false)
  }
  useEffect(
    () => () => {
      clearTimeout(hold.current)
      clearInterval(rep.current)
    },
    [],
  )

  const btn = (dir: 1 | -1, label: string, sign: string) => (
    <button
      type="button"
      className="tb"
      aria-label={`${label} ${what}`}
      onPointerDown={() => {
        held.current = false
        hold.current = setTimeout(() => {
          held.current = true
          setHolding(true)
          move(dir)
          rep.current = setInterval(() => move(dir), REPEAT_MS)
        }, HOLD_MS)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={() => {
        if (!held.current) move(dir)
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
