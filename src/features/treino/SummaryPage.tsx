// Resumo e questionário (US3, FR-039 a FR-042). Salvar fecha o treino, cobre a tela com a onda,
// derruba as folhas e volta ao Início.
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { beltOf, beltUp, rankOf } from '../../core/belts'
import { localDate } from '../../core/ficha'
import { fmtPct, summarize } from '../../core/summary'
import { finishSession, previousVolume } from '../../data/repos/sessions'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { flyCrane } from '../../ui/Crane'
import { dropLeaves } from '../../ui/Leaves'
import { save } from '../../ui/save'
import { playSound } from '../../ui/sound'
import { toast } from '../../ui/Toast'
import { showWave } from '../../ui/WaveCover'
import { loadWorkout, valueOf } from './queries'
import { EMPTY_QUIZ, Quiz, type QuizState } from './Quiz'
import { workout } from './workoutStore'
import './treino.css'

async function loadSummary(db: ReturnType<typeof useDb>) {
  const view = await loadWorkout(db)
  if (!view) return null
  const prev = await previousVolume(db, view.session)
  const summary = summarize({
    previousVolume: prev,
    exercises: view.exercises.map((s) => ({ name: s.ex.name, last: s.last, sets: s.work.map((l) => ({ ...valueOf(l), recordKind: l.recordKind })) })),
  })
  return { view, summary }
}

export function SummaryPage() {
  const db = useDb()
  const navigate = useNavigate()
  const live = useLiveQuery(() => loadSummary(db), [db])
  const [quiz, setQuiz] = useState<QuizState>(EMPTY_QUIZ)
  /** O que estava na tela ao salvar: continua visível enquanto a onda cobre. */
  const [frozen, setFrozen] = useState<Awaited<ReturnType<typeof loadSummary>>>(null)
  const saved = frozen !== null

  // O aviso da última série não deve cobrir o título do resumo.
  useEffect(() => toast.clear(), [])

  if (live.status === 'loading' && !saved) return <div className="page wo" aria-busy="true" />
  if (live.status === 'error' && !saved)
    return (
      <div className="page wo">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  const data = frozen ?? (live.status === 'ok' ? live.data : null)
  if (!data) return <Navigate to="/" replace />
  const { view, summary } = data
  if (!view.exercises.some((s) => s.work.length)) return <Navigate to="/treino" replace />
  const { session, prefs } = view

  const points = async () => rankOf(await db.sessions.filter((s) => s.status === 'done' && !s.deletedAt).toArray(), localDate()).points

  const concluir = () => {
    let up: { kind: 'faixa' | 'grau'; after: number } | null = null
    void save(
      async () => {
        const before = await points()
        await finishSession(db, session.id, {
          effort: quiz.effort,
          energy: quiz.energy,
          pain: quiz.pain,
          note: quiz.note.trim() || null,
        })
        const after = await points()
        const kind = beltUp(before, after)
        up = kind ? { kind, after } : null
      },
      () => {
        setFrozen(data)
        workout.reset()
        showWave()
        playSound('rest', prefs.sound)
        setTimeout(() => navigate('/', { replace: true }), 700)
        setTimeout(() => dropLeaves(6), 900)
        // FR-042: novo grau ou faixa faz o grou voar, com o aviso correspondente
        const gained = up
        if (gained)
          setTimeout(() => {
            flyCrane()
            playSound('pr', prefs.sound)
          }, 1700)
        setTimeout(() => {
          const b = gained ? beltOf(gained.after) : null
          toast.show({
            text: !b ? 'Treino salvo no histórico' : gained!.kind === 'faixa' ? `Faixa ${b.name.toLowerCase()}! Constância é tudo.` : `Novo grau na faixa ${b.name.toLowerCase()}`,
          })
        }, 1500)
      },
    )
  }

  const sealCls = summary.surprises ? 'gold' : summary.records ? 'red' : 'ghost'
  return (
    <div className="page wo sum">
      <div className="hd">
        <button type="button" className="back" aria-label="Voltar ao treino" onClick={() => navigate('/treino')}>
          ‹
        </button>
        <div className="ttl">
          <h2>Treino concluído</h2>
          <span>
            Treino {session.letter} · {session.treinoName}
          </span>
        </div>
      </div>
      <div className="sum2">
        <div className="card">
          <span className="lbl">Volume</span>
          <span className="n">{Math.round(summary.volume).toLocaleString('pt-BR')} kg</span>
          {summary.volumeChangePct !== null && (
            <div className="mu small">
              <span className={summary.volumeChangePct >= 0 ? 'up' : 'down'}>{fmtPct(summary.volumeChangePct)}</span> vs. último {session.letter}
            </div>
          )}
        </div>
        <div className="card">
          <span className="lbl">Recordes</span>
          <div className="row" style={{ marginTop: 6 }}>
            <span className={`rseal ${sealCls}`} aria-hidden="true" />
            <span className="n" style={{ margin: 0 }}>
              {summary.records}
            </span>
          </div>
          <div className="mu small">
            batidos hoje{summary.surprises ? ` · ${summary.surprises} surpresa${summary.surprises > 1 ? 's' : ''}` : ''}
          </div>
        </div>
      </div>
      <div className="card grow sumrows">
        <span className="lbl">Por exercício (volume)</span>
        {summary.rows.map((r) => (
          <div key={r.name} className="var">
            <span>{r.name}</span>
            {r.skipped ? (
              <span className="mu">pulado</span>
            ) : r.changePct === null ? (
              <span className="mu">primeira vez</span>
            ) : (
              <span className={`n ${r.changePct >= 0 ? 'up' : 'down'}`}>{fmtPct(r.changePct)}</span>
            )}
          </div>
        ))}
      </div>
      <div className="card">
        <Quiz value={quiz} onChange={setQuiz} />
      </div>
      <div className="foot">
        <Button onClick={concluir} disabled={saved}>
          Concluir treino
        </Button>
      </div>
    </div>
  )
}
