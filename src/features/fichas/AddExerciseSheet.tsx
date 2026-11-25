import { useMemo, useState } from 'react'
import { offerCreate, searchExercises, type ExerciseOption } from '../../core/library'
import type { CustomExercise } from '../../core/types'
import { Sheet } from '../../ui/Sheet'

const SHOWN = 6

/** Busca na biblioteca e nos exercícios próprios; sem resultado, oferece "Criar “texto”" (FR-017). */
export function AddExerciseSheet({
  custom,
  onPick,
  onCreate,
  onClose,
}: {
  custom: readonly CustomExercise[]
  onPick: (o: ExerciseOption) => void
  onCreate: (name: string) => void
  onClose: () => void
}) {
  const [q, setQ] = useState('')
  const results = useMemo(() => searchExercises(q, custom), [q, custom])
  const create = results.length ? null : offerCreate(q, results)

  return (
    <Sheet open title="Adicionar exercício" onClose={onClose}>
      <input
        className="f"
        aria-label="Buscar exercício"
        placeholder="Digite o nome, ex.: supino"
        autoComplete="off"
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="menu">
        {results.slice(0, SHOWN).map((o) => (
          <button key={o.ref} type="button" onClick={() => onPick(o)}>
            {o.name}
            <span aria-hidden="true">+</span>
          </button>
        ))}
        {create && (
          <button type="button" onClick={() => onCreate(create)}>
            Criar “{create}”<span aria-hidden="true">+</span>
          </button>
        )}
      </div>
    </Sheet>
  )
}
