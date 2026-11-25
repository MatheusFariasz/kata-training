import { useState } from 'react'
import { clampExercise, fmtKg, ruleSentence } from '../../core/ficha'
import { LOAD_STEPS, type FichaExercise, type LoadStep } from '../../core/types'
import { EXERCISE_NAME_MAX, type ExercisePatch } from '../../data/repos/fichaExercises'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** Editar exercício da ficha: nome, séries, faixa de reps e passo de carga, com a regra em uma frase (FR-016). */
export function ExerciseEditSheet({
  exercise,
  onSave,
  onRemove,
  onClose,
}: {
  exercise: FichaExercise
  onSave: (patch: ExercisePatch) => Promise<boolean>
  onRemove: () => Promise<boolean>
  onClose: () => void
}) {
  const [name, setName] = useState(exercise.name)
  const [rule, setRule] = useState({ sets: exercise.sets, repMin: exercise.repMin, repMax: exercise.repMax })
  const [loadStep, setLoadStep] = useState<LoadStep>(exercise.loadStep)

  const bump = (field: 'sets' | 'repMin' | 'repMax', d: number) =>
    setRule((r) => clampExercise({ ...r, [field]: r[field] + d }, field === 'repMax' ? 'repMax' : 'repMin'))

  const stepper = (label: string, field: 'sets' | 'repMin' | 'repMax', what: string) => (
    <div className="set">
      <span>{label}</span>
      <div className="mini">
        <button type="button" aria-label={`Menos ${what}`} onClick={() => bump(field, -1)}>
          −
        </button>
        <span className="n" aria-label={`${label}: ${rule[field]}`}>
          {rule[field]}
        </span>
        <button type="button" aria-label={`Mais ${what}`} onClick={() => bump(field, 1)}>
          +
        </button>
      </div>
    </div>
  )

  const sentence = ruleSentence({ ...rule, loadStep })
  return (
    <Sheet open title="Editar exercício" onClose={onClose}>
      <input className="f" aria-label="Nome do exercício" value={name} maxLength={EXERCISE_NAME_MAX} onChange={(e) => setName(e.target.value)} />
      <div>
        {stepper('Séries', 'sets', 'séries')}
        {stepper('Repetições de', 'repMin', 'repetições no mínimo')}
        {stepper('até', 'repMax', 'repetições no máximo')}
      </div>
      <span className="lbl">Ao chegar em {rule.repMax} reps, subir</span>
      <div className="quick">
        {LOAD_STEPS.map((s) => (
          <button key={s} type="button" aria-pressed={s === loadStep} onClick={() => setLoadStep(s)}>
            +{fmtKg(s)} kg
          </button>
        ))}
      </div>
      <div className="rule" aria-live="polite">
        {sentence}
      </div>
      <Button onClick={async () => (await onSave({ name, ...rule, loadStep })) && onClose()}>Salvar</Button>
      <Button variant="danger" confirmLabel="Toque de novo para remover" onClick={async () => (await onRemove()) && onClose()}>
        Remover da ficha
      </Button>
    </Sheet>
  )
}
