import { useEffect, useRef, useState } from 'react'
import { fmtKg } from '../../core/ficha'
import type { FichaExercise } from '../../core/types'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

const CONFIRM_MS = 3000

/** Menu ⋯ do exercício (FR-031). */
export function ExerciseMenu({
  ex,
  canExtra,
  hasLogs,
  complete,
  onTable,
  onNote,
  onStepCycle,
  onExtra,
  onRemoveLast,
  onSkip,
  onClose,
}: {
  ex: FichaExercise
  canExtra: boolean
  hasLogs: boolean
  complete: boolean
  onTable: () => void
  onNote: () => void
  onStepCycle: () => void
  onExtra: () => void
  onRemoveLast: () => void
  onSkip: () => void
  onClose: () => void
}) {
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Sheet open title={ex.name} onClose={onClose}>
      <div className="menu">
        <button type="button" onClick={onTable}>
          Ver tabela de séries <span aria-hidden="true">›</span>
        </button>
        <button type="button" onClick={onNote}>
          Observação <span>{ex.note || 'Nenhuma'}</span>
        </button>
        <button type="button" onClick={onStepCycle}>
          Passo da carga <span>{fmtKg(ex.loadStep)} kg</span>
        </button>
        {canExtra && (
          <button type="button" onClick={onExtra}>
            Fazer série extra <span aria-hidden="true">›</span>
          </button>
        )}
        {hasLogs && (
          <button
            type="button"
            className="red"
            onClick={() => {
              if (!armed) {
                setArmed(true)
                clearTimeout(timer.current)
                timer.current = setTimeout(() => setArmed(false), CONFIRM_MS)
                return
              }
              onRemoveLast()
            }}
          >
            {armed ? 'Toque de novo para remover' : 'Remover a última série'} <span aria-hidden="true">›</span>
          </button>
        )}
        <button type="button" onClick={onSkip}>
          {complete ? 'Ir para o próximo' : 'Pular este exercício'} <span aria-hidden="true">›</span>
        </button>
      </div>
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
