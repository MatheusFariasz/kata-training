// Lista do treino em andamento (FR-019): título, contador, barra em onda e a meta de todas as séries.
// Sair mantém o treino para retomar (FR-020).
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { fmtSet } from '../../core/progression'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { toast } from '../../ui/Toast'
import { FinishSheet } from './FinishSheet'
import { doneCount, isComplete, loadWorkout, plannedTargets, reachOf } from './queries'
import { lastExercise, useWorkoutUi } from './workoutStore'
import './treino.css'

export function WorkoutList() {
  const db = useDb()
  const navigate = useNavigate()
  const live = useLiveQuery(() => loadWorkout(db), [db])
  const extra = useWorkoutUi((s) => s.extra)
  const [confirm, setConfirm] = useState<string[] | null>(null)
  const [params] = useSearchParams()

  if (live.status === 'loading') return <div className="page wo" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page wo">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  if (!live.data) return <Navigate to="/" replace />

  const { session, exercises } = live.data
  // Aberto pelo aviso do descanso: volta ao exercício em que a pessoa estava (contracts/routes.md).
  const last = params.get('from') === 'aviso' ? lastExercise() : null
  if (last && exercises.some((s) => s.ex.id === last)) return <Navigate to={`/treino/${last}`} replace />
  const completed = exercises.filter((s) => isComplete(s, extra[s.ex.id])).length
  const totalSets = exercises.reduce((t, s) => t + s.ex.sets, 0)
  const doneSets = exercises.reduce((t, s) => t + doneCount(s), 0)
  const pct = totalSets ? (100 * doneSets) / totalSets : 0

  /** FR-038: precisa de ao menos uma série; com séries abertas, confirma com a lista. */
  const finish = () => {
    if (!exercises.some((s) => s.work.length)) {
      toast.show({ text: 'Registre ao menos uma série para finalizar' })
      return
    }
    const missing = exercises.filter((s) => s.work.length < s.ex.sets).map((s) => s.ex.name)
    if (missing.length) setConfirm(missing)
    else navigate('/treino/resumo')
  }

  return (
    <div className="page wo">
      <div className="hd">
        <button type="button" className="back" aria-label="Sair do treino. O progresso fica salvo" onClick={() => navigate('/')}>
          ×
        </button>
        <div className="ttl">
          <h2>Treino {session.letter}</h2>
          <span>{session.treinoName}</span>
        </div>
        <span className="n count" aria-label={`${completed} de ${exercises.length} exercícios completos`}>
          {completed}/{exercises.length}
        </span>
      </div>
      <div className="prog" role="progressbar" aria-label="Séries feitas" aria-valuemin={0} aria-valuemax={totalSets} aria-valuenow={doneSets}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <div className="exl grow">
        {exercises.map((s) => {
          const ok = isComplete(s, extra[s.ex.id])
          const sunny = reachOf(s, extra[s.ex.id])
          const meta = s.fresh && !s.work.length ? 'primeira vez' : plannedTargets(s).map(fmtSet).join(' · ')
          return (
            <button
              key={s.ex.id}
              type="button"
              className={`ex${ok ? ' done' : ''}${sunny ? ' sunny' : ''}`}
              aria-description={sunny ? 'Recorde ao alcance' : undefined}
              onClick={() => navigate(`/treino/${s.ex.id}`)}
            >
              {sunny && <span className="rsun" data-testid="reach-sun" aria-hidden="true" />}
              <span className="tx">
                <b>{s.ex.name}</b>
                <span className="meta">meta: {meta}</span>
              </span>
              <span className="pg" aria-label={`${doneCount(s)} de ${s.ex.sets} séries`}>
                {doneCount(s)}
                <small>/{s.ex.sets}</small>
              </span>
            </button>
          )
        })}
      </div>
      <div className="foot">
        <Button onClick={finish}>Finalizar treino</Button>
      </div>
      {confirm && <FinishSheet missing={confirm} onClose={() => setConfirm(null)} onFinish={() => navigate('/treino/resumo')} />}
    </div>
  )
}
