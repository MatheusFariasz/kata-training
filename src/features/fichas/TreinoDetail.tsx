// Detalhe do treino (US4): exercícios, editar nome e cor, excluir e adicionar exercício.
import { useState } from 'react'
import { PageTitle } from '../../ui/usePageTitle'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { letterOf, type FichaExercise } from '../../core/types'
import { createCustom } from '../../data/repos/customExercises'
import { addExercise, removeExercise, updateExercise } from '../../data/repos/fichaExercises'
import { deleteTreino, updateTreino } from '../../data/repos/treinos'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { TagSeal } from '../../ui/TagSeal'
import { toast } from '../../ui/Toast'
import { Coach } from '../dicas/Coach'
import { AddExerciseSheet } from './AddExerciseSheet'
import { ExerciseEditSheet } from './ExerciseEditSheet'
import { loadCustom, loadTreino } from './queries'
import { TreinoSheet } from './TreinoSheet'
import './fichas.css'

type Open = null | 'treino' | 'delete' | 'add' | { edit: FichaExercise }

export function TreinoDetail() {
  const db = useDb()
  const { treinoId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isNew = (location.state as { isNew?: boolean } | null)?.isNew === true
  const [open, setOpen] = useState<Open>(isNew ? 'treino' : null)
  const live = useLiveQuery(async () => ({ view: await loadTreino(db, treinoId), custom: await loadCustom(db) }), [db, treinoId])

  const back = () => navigate('/fichas')
  const close = () => {
    setOpen(null)
    if (isNew) navigate('.', { replace: true, state: null })
  }

  if (live.status === 'loading') return <div className="page" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page">
        <div className="row">
          <button type="button" className="back" aria-label="Voltar às fichas" onClick={back}>
            ‹
          </button>
        </div>
        <ErrorState onRetry={live.retry} />
      </div>
    )
  const { view, custom } = live.data
  if (!view) return <Navigate to="/fichas" replace />

  const { treino, ficha, siblings, exercises } = view
  const letter = letterOf(treino.position)

  const askDelete = () => {
    if (siblings < 2) {
      toast.show({ text: 'A ficha precisa de ao menos um treino.' })
      return
    }
    setOpen('delete')
  }

  const added = () => {
    setOpen(null)
    toast.show({ text: 'Adicionado à ficha' })
  }

  return (
    <div className="page">
      <div className="row">
        <button type="button" className="back" aria-label="Voltar às fichas" onClick={back}>
          ‹
        </button>
        <TagSeal letter={letter} color={treino.color} />
        <div className="tdh">
          <PageTitle title={treino.name} />
          <h1>{treino.name}</h1>
          <span className="mu">
            Treino {letter}
            {ficha ? ` · ${ficha.name}` : ''}
          </span>
        </div>
        <button type="button" className="icb" data-tip="editar" aria-label="Editar nome e cor" onClick={() => setOpen('treino')}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16z" />
            <path d="M14 6l4 4" />
          </svg>
        </button>
        <button type="button" className="icb del" aria-label={`Excluir treino ${letter}`} onClick={askDelete}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
          </svg>
        </button>
      </div>

      <div className="card grow exlist">
        {exercises.length ? (
          exercises.map((e) => (
            <button key={e.id} type="button" className="li" onClick={() => setOpen({ edit: e })}>
              <span>{e.name}</span>
              <span>
                {e.sets} × {e.repMin}–{e.repMax}
                <svg className="pen" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                </svg>
              </span>
            </button>
          ))
        ) : (
          <p className="mu" style={{ padding: '14px 0' }}>
            Nenhum exercício ainda.
          </p>
        )}
      </div>
      <Button variant="ghost" data-tip="add" onClick={() => setOpen('add')}>
        + Adicionar exercício
      </Button>
      <p className="mu note">Toque num exercício para editar ou remover.</p>
      {!open && <Coach screen="fdet" />}

      {open === 'treino' && (
        <TreinoSheet
          letter={letter}
          isNew={isNew}
          name={treino.name}
          color={treino.color}
          onClose={close}
          onSave={(v) => save(() => updateTreino(db, treino.id, v))}
        />
      )}
      {open === 'delete' && (
        <Sheet open title={`Excluir treino ${letter}?`} onClose={close}>
          <p className="mu">
            {exercises.length} {exercises.length === 1 ? 'exercício sai' : 'exercícios saem'} desta ficha. O histórico continua salvo.
          </p>
          <Button variant="danger" onClick={() => void save(() => deleteTreino(db, treino.id), back)}>
            Excluir treino {letter}
          </Button>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
        </Sheet>
      )}
      {open === 'add' && (
        <AddExerciseSheet
          custom={custom}
          onClose={close}
          onPick={(o) => void save(() => addExercise(db, db.userId, treino.id, { ref: o.ref, name: o.name }), added)}
          onCreate={(name) =>
            void save(async () => {
              const c = await createCustom(db, db.userId, name)
              await addExercise(db, db.userId, treino.id, { ref: c.ref, name: c.name })
            }, added)
          }
        />
      )}
      {open && typeof open === 'object' && (
        <ExerciseEditSheet
          exercise={open.edit}
          onClose={close}
          onSave={(patch) => save(() => updateExercise(db, open.edit.id, patch))}
          onRemove={() => save(() => removeExercise(db, open.edit.id))}
        />
      )}
    </div>
  )
}
