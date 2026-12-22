import { useState } from 'react'
import { fmtKg } from '../../core/ficha'
import type { SetValue } from '../../core/types'
import { say } from '../../ui/announce'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

const parse = (s: string) => Number.parseFloat(s.replace(',', '.'))

/**
 * Digitar carga e reps (FR-024) ou "Corrigir série N" (FR-030).
 * Avisa quando a carga passa 25% da maior carga da última vez.
 */
export function EditSetSheet({
  title,
  value,
  lastMaxW,
  onSave,
  onRemove,
  removeConfirm = 'Toque de novo para remover',
  onClose,
}: {
  title: string
  value: SetValue
  /** Maior carga da última vez (0 = sem última vez). */
  lastMaxW: number
  onSave: (v: SetValue) => Promise<boolean> | boolean
  onRemove?: () => Promise<boolean> | boolean
  /** Texto do segundo toque ao remover. */
  removeConfirm?: string
  onClose: () => void
}) {
  const [w, setW] = useState(fmtKg(value.w))
  const [r, setR] = useState(String(value.r))
  const [warn, setWarn] = useState(false)

  const wNum = () => Math.max(0, Number.isFinite(parse(w)) ? parse(w) : 0)
  const rNum = () => Math.max(1, Math.round(Number.isFinite(parse(r)) ? parse(r) : 1))
  const setWeight = (n: number) => {
    setW(fmtKg(Math.max(0, Math.round(n * 100) / 100)))
    setWarn(false)
    say(`${fmtKg(Math.max(0, Math.round(n * 100) / 100))} kg`)
  }
  const setReps = (n: number) => {
    setR(String(n))
    say(`${n} reps`)
  }

  const save = async () => {
    const v = { w: wNum(), r: rNum() }
    if (lastMaxW > 0 && v.w > lastMaxW * 1.25 && !warn) {
      setWarn(true)
      return
    }
    if (await onSave(v)) onClose()
  }

  return (
    <Sheet open title={title} onClose={onClose}>
      <div className="st">
        <button type="button" aria-label="Menos carga" onClick={() => setWeight(wNum() - 2.5)}>
          −
        </button>
        <label>
          <small>Carga (kg)</small>
          <input inputMode="decimal" aria-label="Carga em kg" value={w} onFocus={(e) => e.target.select()} onChange={(e) => (setW(e.target.value), setWarn(false))} />
        </label>
        <button type="button" aria-label="Mais carga" onClick={() => setWeight(wNum() + 2.5)}>
          +
        </button>
      </div>
      <div className="quick">
        {lastMaxW > 0 && (
          <button type="button" onClick={() => setWeight(lastMaxW)}>
            Última {fmtKg(lastMaxW)}
          </button>
        )}
        <button type="button" onClick={() => setWeight(wNum() - 5)}>
          −5
        </button>
        <button type="button" onClick={() => setWeight(wNum() + 2.5)}>
          +2,5
        </button>
        <button type="button" onClick={() => setWeight(wNum() + 5)}>
          +5
        </button>
      </div>
      <div className="st">
        <button type="button" aria-label="Menos repetições" onClick={() => setReps(Math.max(1, rNum() - 1))}>
          −
        </button>
        <label>
          <small>Repetições</small>
          <input inputMode="numeric" aria-label="Repetições" value={r} onFocus={(e) => e.target.select()} onChange={(e) => setR(e.target.value)} />
        </label>
        <button type="button" aria-label="Mais repetições" onClick={() => setReps(rNum() + 1)}>
          +
        </button>
      </div>
      {warn && (
        <div className="warnmsg" role="alert">
          Isso é mais de 25% acima da sua maior carga da última vez ({fmtKg(lastMaxW)} kg). Confira antes de salvar.
        </div>
      )}
      <Button onClick={() => void save()}>{warn ? 'Salvar mesmo assim' : 'Salvar'}</Button>
      {onRemove && (
        <Button variant="danger" confirmLabel={removeConfirm} onClick={async () => (await onRemove()) && onClose()}>
          Remover esta série
        </Button>
      )}
    </Sheet>
  )
}
