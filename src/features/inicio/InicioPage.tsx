// Início PROVISÓRIO (até a US6): só o que a US1 precisa para começar ou retomar o treino.
// A US6 troca por dia e data, saudação, card "Hoje" completo e a fila da semana.
import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import { letterOf } from '../../core/types'
import { activeFicha } from '../../data/repos/fichas'
import { currentSession, startSession } from '../../data/repos/sessions'
import { sessionLogs } from '../../data/repos/setLogs'
import { listTreinos } from '../../data/repos/treinos'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { TagSeal } from '../../ui/TagSeal'

async function loadHome(db: ReturnType<typeof useDb>) {
  const ficha = await activeFicha(db)
  const treinos = ficha ? await listTreinos(db, ficha.id) : []
  const session = await currentSession(db)
  let progress: { done: number; total: number } | null = null
  if (session) {
    const exs = await db.fichaExercises.where('treinoId').equals(session.treinoId).filter((e) => !e.deletedAt).toArray()
    const logs = (await sessionLogs(db, session.id)).filter((l) => !l.isWarmup)
    const done = exs.filter((e) => logs.filter((l) => l.fichaExerciseId === e.id).length >= e.sets).length
    progress = { done, total: exs.length }
  }
  return { ficha, treinos, session, progress }
}

export function InicioPage() {
  const db = useDb()
  const navigate = useNavigate()
  const guard = useContext(GuardContext)
  const live = useLiveQuery(() => loadHome(db), [db])
  const [starting, setStarting] = useState(false)

  // A guarda de /treino só libera quando vê o treino em andamento.
  useEffect(() => {
    if (starting && guard.inProgress) navigate('/treino')
  }, [starting, guard.inProgress, navigate])

  if (live.status === 'loading') return <div className="page" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  const { ficha, treinos, session, progress } = live.data

  return (
    <div className="page">
      <div className="ptop">
        <div>
          <h1>Início</h1>
          {ficha && <small>{ficha.name}</small>}
        </div>
      </div>
      {session && progress ? (
        <div className="card" style={{ display: 'grid', gap: 10 }}>
          <span className="lbl">Em andamento</span>
          <div className="row">
            <TagSeal letter={session.letter} color={session.color} />
            <b>{session.treinoName}</b>
          </div>
          <Button onClick={() => navigate('/treino')}>
            Retomar treino · {progress.done}/{progress.total}
          </Button>
        </div>
      ) : (
        treinos.map((t) => (
          <div key={t.id} className="card row sp">
            <span className="row">
              <TagSeal letter={letterOf(t.position)} color={t.color} small />
              <b>{t.name}</b>
            </span>
            <Button
              style={{ width: 'auto', minHeight: 44, padding: '0 16px', fontSize: 16 }}
              onClick={() =>
                void save(async () => {
                  await startSession(db, t.id)
                  setStarting(true)
                })
              }
            >
              Começar treino {letterOf(t.position)}
            </Button>
          </div>
        ))
      )}
    </div>
  )
}
