// Editar treino salvo (Feature 2, US2). Tudo fica num rascunho: nada muda no histórico até "Salvar treino".
import { useRef, useState } from 'react'
import { Navigate, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { fmtKg, localDate } from '../../core/ficha'
import type { Session, SetLog } from '../../core/types'
import { firstDay, saveSessionEdit } from '../../data/repos/editSession'
import { sessionLogs } from '../../data/repos/setLogs'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { toast } from '../../ui/Toast'
import { EditSetSheet } from '../treino/EditSetSheet'
import { Quiz, type QuizState } from '../treino/Quiz'
import '../treino/treino.css'
import { DeleteSessionSheet } from './DeleteSessionSheet'
import './historico.css'

interface DraftSet {
  id: string | null
  w: number
  r: number
}
interface DraftExercise {
  id: string
  name: string
  sets: DraftSet[]
}
interface Draft {
  date: string
  quiz: QuizState
  exercises: DraftExercise[]
}

/** Passo depois da última pergunta: mostra as respostas com "Refazer". */
const QUIZ_DONE = 4

function draftOf(s: Session, logs: readonly SetLog[]): Draft {
  const exercises = new Map<string, DraftExercise>()
  for (const l of [...logs].filter((x) => !x.isWarmup).sort((a, b) => a.loggedAt.localeCompare(b.loggedAt) || a.position - b.position)) {
    const e = exercises.get(l.fichaExerciseId) ?? { id: l.fichaExerciseId, name: l.exerciseName, sets: [] }
    e.sets.push({ id: l.id, w: l.weightKg, r: l.reps })
    exercises.set(e.id, e)
  }
  return { date: s.localDate, quiz: { step: QUIZ_DONE, effort: s.effort, energy: s.energy, pain: s.pain, note: s.note ?? '' }, exercises: [...exercises.values()] }
}

export function EditSessionPage() {
  const db = useDb()
  const { sessionId = '' } = useParams()
  const live = useLiveQuery(async () => {
    const session = await db.sessions.get(sessionId)
    if (!session || session.deletedAt || session.status !== 'done') return null
    return { session, logs: await sessionLogs(db, sessionId), first: await firstDay(db) }
  }, [db, sessionId])
  // Depois de salvar ou apagar, a própria tela decide para onde ir.
  const leaving = useRef(false)

  if (live.status === 'loading') return <div className="page" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  if (!live.data) return leaving.current ? null : <Navigate to="/historico" replace />
  return <Editor key={sessionId} {...live.data} leaving={leaving} />
}

function Editor({ session, logs, first, leaving }: { session: Session; logs: SetLog[]; first: string | null; leaving: { current: boolean } }) {
  const db = useDb()
  const navigate = useNavigate()
  const [initial] = useState(() => draftOf(session, logs))
  const [draft, setDraft] = useState(initial)
  const [open, setOpen] = useState<null | 'delete' | { ex: DraftExercise; i: number }>(null)
  const key = (d: Draft) => JSON.stringify({ ...d, quiz: { ...d.quiz, step: 0 } })
  const dirty = key(draft) !== key(initial)
  const blocker = useBlocker(() => dirty && !leaving.current)
  const total = draft.exercises.reduce((n, e) => n + e.sets.length, 0)
  const today = localDate()

  const leave = (date: string) => navigate(`/historico/${date.slice(0, 7)}`, { replace: true, state: { day: Number(date.slice(8, 10)) } })
  const setSets = (exId: string, fn: (s: DraftSet[]) => DraftSet[]) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, sets: fn(e.sets) } : e)).filter((e) => e.sets.length) }))

  const saveAll = () =>
    void save(
      () =>
        saveSessionEdit(db, session.id, {
          date: draft.date,
          answers: { effort: draft.quiz.effort, energy: draft.quiz.energy, pain: draft.quiz.pain, note: draft.quiz.note },
          sets: draft.exercises.flatMap((e) => e.sets.map((s) => ({ ...s, fichaExerciseId: e.id }))),
        }),
      () => {
        leaving.current = true
        leave(draft.date)
        toast.show({ text: 'Treino corrigido' })
      },
    )

  const editing = open && open !== 'delete' ? open : null
  return (
    <div className="page edits">
      <div className="hd">
        <button type="button" className="back" aria-label="Voltar ao Histórico" onClick={() => leave(session.localDate)}>
          ‹
        </button>
        <div className="ttl">
          <h1>Editar treino</h1>
          <span>
            {session.letter} · {session.treinoName}
          </span>
        </div>
      </div>

      <div className="elist grow">
        <label className="eday">
          <span>Dia do treino</span>
          <input
            type="date"
            className="f"
            value={draft.date}
            min={first && first < session.localDate ? first : session.localDate}
            max={today}
            onChange={(e) => e.target.value && setDraft((d) => ({ ...d, date: e.target.value }))}
          />
        </label>
        {draft.exercises.map((ex) => (
          <section key={ex.id} className="card eex">
            <h2>{ex.name}</h2>
            <div className="esets">
              {ex.sets.map((s, i) => (
                <button key={s.id ?? `n${i}`} type="button" aria-label={`${ex.name}, série ${i + 1}: ${s.w ? `${fmtKg(s.w)} kg × ` : ''}${s.r}`} onClick={() => setOpen({ ex, i })}>
                  {s.w ? `${fmtKg(s.w)}×${s.r}` : s.r}
                </button>
              ))}
              <button type="button" className="add" aria-label={`Adicionar série em ${ex.name}`} onClick={() => setSets(ex.id, (l) => [...l, { ...l[l.length - 1], id: null }])}>
                + série
              </button>
            </div>
          </section>
        ))}
        <div className="card">
          <Quiz value={draft.quiz} onChange={(quiz) => setDraft((d) => ({ ...d, quiz }))} />
        </div>
      </div>

      <div className="foot">
        <Button disabled={!dirty} onClick={saveAll}>
          Salvar treino
        </Button>
      </div>

      {editing && (
        <EditSetSheet
          title={`${editing.ex.name} · série ${editing.i + 1}`}
          value={editing.ex.sets[editing.i]}
          lastMaxW={0}
          onClose={() => setOpen((o) => (o === open ? null : o))}
          onSave={(v) => {
            setSets(editing.ex.id, (l) => l.map((s, i) => (i === editing.i ? { ...s, ...v } : s)))
            return true
          }}
          removeConfirm={editing.ex.sets.length > 1 ? undefined : total > 1 ? 'Toque de novo: o exercício sai do treino' : undefined}
          onRemove={() => {
            if (total === 1) {
              setOpen('delete')
              return false
            }
            setSets(editing.ex.id, (l) => l.filter((_, i) => i !== editing.i))
            return true
          }}
        />
      )}
      {open === 'delete' && (
        <DeleteSessionSheet
          session={session}
          note="Um treino precisa de ao menos uma série. Se ele não deveria existir, apague."
          onClose={() => setOpen(null)}
          onDeleted={() => {
            leaving.current = true
            leave(session.localDate)
          }}
        />
      )}
      <Sheet open={blocker.state === 'blocked'} title="Descartar as mudanças?" onClose={() => blocker.reset?.()}>
        <p className="mu">O que você mudou neste treino ainda não foi salvo.</p>
        <Button onClick={() => blocker.reset?.()}>Continuar editando</Button>
        <Button variant="danger" onClick={() => blocker.proceed?.()}>
          Descartar
        </Button>
      </Sheet>
    </div>
  )
}
