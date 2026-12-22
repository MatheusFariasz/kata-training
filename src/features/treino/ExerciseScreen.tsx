// Tela do exercício (US1, FR-021 a FR-032): meta da série com a última vez embaixo, − e +,
// "Feito" com um toque, descanso automático, aquecimento, correções e menu ⋯.
import { useEffect, useState, type CSSProperties } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { fmtKg } from '../../core/ficha'
import { fmtSet } from '../../core/progression'
import { isRecord, recordKind, recordLabel, recordSuggestion } from '../../core/records'
import { clock, restLeft } from '../../core/rest'
import { LOAD_STEPS, type SetLog, type SetValue } from '../../core/types'
import { updateExercise } from '../../data/repos/fichaExercises'
import { correctSet, logSet, removeSet } from '../../data/repos/setLogs'
import { useLiveQuery } from '../../data/useLiveQuery'
import { DoneButton } from '../../ui/DoneButton'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { Button } from '../../ui/Button'
import { playSound, vibrate } from '../../ui/sound'
import { usePageTitle } from '../../ui/usePageTitle'
import { showSunrise } from '../../ui/Sunrise'
import { toast } from '../../ui/Toast'
import { Coach } from '../dicas/Coach'
import { EditSetSheet } from './EditSetSheet'
import { ExerciseMenu } from './ExerciseMenu'
import {
  bestNow,
  bestSetNow,
  hasRecord,
  isComplete,
  loadWorkout,
  reachOf,
  safeTargetOf,
  targetOf,
  valueOf,
  type ExerciseState,
  type WorkoutView,
} from './queries'
import { RecordButton, RecordMessage } from './RecordMode'
import { RestTimer } from './RestTimer'
import { SetTableSheet } from './SetTableSheet'
import { SetTabs } from './SetTabs'
import { TuneRow } from './TuneRow'
import { useWorkoutUi, workout } from './workoutStore'
import './treino.css'

/** Tempo para quem usa leitor de tela achar o Desfazer (Feature 2, FR-024). */
const UNDO_MS = 12_000
const roundTo = (v: number, step: number) => Math.max(0, Math.round(v / step) * step)

type Open = null | 'menu' | 'table' | 'note' | { edit: 'current' } | { edit: SetLog; n: number }

export function ExerciseScreen() {
  const db = useDb()
  const { fichaExerciseId = '' } = useParams()
  const live = useLiveQuery(() => loadWorkout(db), [db])

  useEffect(() => workout.open(fichaExerciseId), [fichaExerciseId])

  if (live.status === 'loading') return <div className="page wo" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page wo">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  if (!live.data) return <Navigate to="/" replace />
  const state = live.data.exercises.find((s) => s.ex.id === fichaExerciseId)
  if (!state) return <Navigate to="/treino" replace />
  return <Exercise key={state.ex.id} view={live.data} state={state} />
}

function Exercise({ view, state }: { view: WorkoutView; state: ExerciseState }) {
  const db = useDb()
  const navigate = useNavigate()
  const { session, prefs, exercises } = view
  const { ex, cfg, last, fresh, work, logs } = state
  usePageTitle(ex.name)
  const ui = useWorkoutUi((s) => s)
  const [open, setOpen] = useState<Open>(null)

  const n = work.length
  const complete = isComplete(state, ui.extra[ex.id])
  const raw = targetOf(state)
  const best = bestNow(state)
  const bs = bestSetNow(state)
  const rec = hasRecord(state)
  const prMode = ui.prMode && rec && !complete && !ui.warm
  const base: SetValue = ui.warm
    ? { w: roundTo(raw.w * 0.5, cfg.step), r: 10 }
    : prMode
      ? recordSuggestion(raw, best, bs, cfg)
      : safeTargetOf(state)
  const cur: SetValue = ui.override ?? base
  const isPR = !ui.warm && !complete && rec && isRecord(cur, best)
  const reach = !ui.warm && reachOf(state, ui.extra[ex.id])
  const recLabel = prMode && bs ? recordLabel(bs) : null
  const lastSet = last[Math.min(n, last.length - 1)]
  const lastMaxW = last.length ? Math.max(...last.map((s) => s.w)) : 0
  const hasWeight = cur.w > 0 || fresh || last.some((s) => s.w > 0)
  const others = exercises.filter((s) => s.ex.id !== ex.id && s.work.length < s.ex.sets)
  const resting = ui.rest !== null

  const label = complete
    ? 'Exercício completo'
    : ui.warm
      ? 'Aquecimento · não conta como série'
      : prMode
        ? 'Modo recorde'
        : n >= ex.sets
        ? `Série extra ${n + 1}`
        : `Série ${n + 1} de ${ex.sets}`

  const goNext = () => {
    const i = exercises.findIndex((s) => s.ex.id === ex.id)
    const order = [...exercises.slice(i + 1), ...exercises.slice(0, i)]
    const next = order.find((s) => s.work.length < s.ex.sets)
    navigate(next ? `/treino/${next.ex.id}` : '/treino', { replace: true })
  }

  const bump = (kind: 'w' | 'r', dir: 1 | -1) => {
    const v = { ...cur }
    if (kind === 'w') v.w = Math.max(0, Math.round((cur.w + dir * cfg.step) * 100) / 100)
    else v.r = Math.max(1, cur.r + dir)
    vibrate(5, prefs.vibration)
    workout.setOverride(v)
  }

  const commit = async (v: SetValue) => {
    const warmup = ui.warm
    const kind = rec ? recordKind(v, best, { mode: prMode, warmup }) : 'none'
    const ok = await save(async () => {
      const row = await logSet(db, session.id, ex, { ...v, warmup, recordKind: kind })
      workout.logged({ logId: row.id, exerciseId: ex.id })
      const works = n + (warmup ? 0 : 1)
      const doneNow = works >= ex.sets
      const undoAction = { label: 'Desfazer', onClick: () => void undo(row.id) }
      if (kind !== 'none') {
        const rm = fmtKg(Math.round(v.w * (1 + v.r / 30) * 10) / 10)
        showSunrise(kind === 'surprise')
        playSound(kind === 'surprise' ? 'rare' : 'pr', prefs.sound)
        vibrate(kind === 'surprise' ? [30, 60, 30, 60, 60] : [30, 60, 30], prefs.vibration)
        toast.show({
          text: kind === 'surprise' ? `Recorde surpresa! 1RM est. ${rm} kg` : `Recorde! 1RM est. ${rm} kg`,
          kind: kind === 'surprise' ? 'rare' : 'pr',
          durationMs: UNDO_MS,
          action: undoAction,
        })
      } else {
        vibrate(15, prefs.vibration)
        playSound(warmup ? 'warm' : 'set', prefs.sound)
        toast.show({
          text: warmup ? 'Aquecimento registrado' : `Série ${works} registrada: ${fmtSet(v)}`,
          durationMs: UNDO_MS,
          action: undoAction,
        })
      }
      if (doneNow && !warmup) workout.stopRest()
      else workout.startRest(warmup ? prefs.restWarmS : prefs.restS, warmup)
    })
    return ok
  }

  const undo = async (logId: string) => {
    await save(async () => {
      await removeSet(db, logId)
      workout.clearUndo()
      workout.stopRest()
      toast.show({ text: 'Série desfeita' })
    })
  }

  const tap = () => {
    if (complete) return goNext()
    if (resting && !ui.restWarn) {
      workout.warnRest()
      vibrate([20, 40, 20], prefs.vibration)
      const left = restLeft(ui.rest!.endsAt, Date.now()).seconds
      toast.show({ text: `Ainda faltam ${clock(left)} de descanso. Toque de novo para registrar.` })
      return
    }
    void commit(cur)
  }

  const pos = Math.max(0, Math.min(100, ((cur.r - cfg.lo) / Math.max(1, cfg.hi - cfg.lo)) * 100))
  const doneLabel = complete
    ? others.length
      ? 'Próximo exercício ›'
      : 'Ver lista ›'
    : ui.restWarn
      ? 'Registrar agora'
      : ui.warm
        ? 'Feito · aquec.'
        : prMode
          ? isPR
            ? 'Tentar recorde'
            : 'Feito (sem recorde)'
          : 'Feito'
  const variant = complete ? 'next' : ui.restWarn ? 'wait' : ui.warm ? 'warm' : prMode && isPR ? 'record' : 'normal'

  const cue = complete
    ? 'Todas as séries feitas. Série extra pelo menu ⋯'
    : ui.restWarn
      ? 'Ainda no descanso. Toque de novo para registrar.'
      : 'Fez diferente? Ajuste acima antes de tocar'

  return (
    <div className={`page wo ex-screen${prMode ? ' prm' : ''}`}>
      <span className="bigsun" aria-hidden="true" />
      <div className="hd">
        <button type="button" className="back" aria-label="Voltar à lista" onClick={() => navigate('/treino')}>
          ‹
        </button>
        <div className="ttl">
          <h2>{ex.name}</h2>
          <span>
            Ficha: {ex.sets} séries · {ex.repMin} a {ex.repMax} reps{ex.note ? ` · ${ex.note}` : ''}
          </span>
        </div>
        <button type="button" className="back" aria-label="Mais opções" onClick={() => setOpen('menu')}>
          ⋯
        </button>
      </div>

      <div data-tip="series">
        <SetTabs sets={ex.sets} work={work} complete={complete} warm={ui.warm} onWarm={() => workout.toggleWarm()} onFix={(log, i) => setOpen({ edit: log, n: i })} />
      </div>

      <section className={`target grow${ui.warm && !complete ? ' warm' : ''}`} aria-label="Meta da série">
        {isPR && !prMode && <span className="sun gold" data-testid="surprise-sun" aria-hidden="true" />}
        <span className="tl">{label}</span>
        <div className="tbody" data-tip="ajuste">
          {complete ? (
            <span className="tn">
              {n}
              <small>séries</small>
            </span>
          ) : (
            <>
              {hasWeight && (
                <TuneRow kind="w" value={fmtKg(cur.w)} unit="kg" what={`${fmtKg(cfg.step)} kg`} onStep={(d) => bump('w', d)} onEdit={() => setOpen({ edit: 'current' })}>
                  <div className="under">
                    {ui.warm ? (
                      'metade da carga da série'
                    ) : recLabel ? (
                      recLabel.weight
                    ) : lastSet && !fresh ? (
                      <>
                        última vez: <b>{fmtKg(lastSet.w)} kg</b>
                      </>
                    ) : (
                      'primeira vez: ajuste a carga'
                    )}
                  </div>
                </TuneRow>
              )}
              <TuneRow kind="r" value={String(cur.r)} unit="reps" what="1 repetição" onStep={(d) => bump('r', d)} onEdit={() => setOpen({ edit: 'current' })}>
                {recLabel ? (
                  <div className="under">{recLabel.reps}</div>
                ) : !ui.warm && (
                  <>
                    <div className="under">
                      {lastSet && !fresh ? (
                        <>
                          última vez: <b>{lastSet.r}</b> ·{' '}
                        </>
                      ) : null}
                      faixa {cfg.lo} a {cfg.hi}
                    </div>
                    <div className="rng" aria-hidden="true">
                      <i style={{ left: `${pos}%` } as CSSProperties} />
                    </div>
                  </>
                )}
              </TuneRow>
            </>
          )}
        </div>
        {!complete && !ui.warm && <RecordMessage mode={prMode} passes={isPR} best={best} value={cur} />}
      </section>

      <div className="bar2">
        {rec && !complete && !ui.warm && <RecordButton on={prMode} reach={reach} onToggle={() => workout.togglePrMode()} />}
        {ui.rest && <RestTimer rest={ui.rest} />}
      </div>

      <div className="foot" data-tip="feito">
        <DoneButton label={doneLabel} level={n / ex.sets} variant={variant} onTap={tap} />
        <div className="cue">{cue}</div>
      </div>

      {!open && <Coach screen="ex" />}
      {open === 'menu' && (
        <ExerciseMenu
          ex={ex}
          canExtra={n >= ex.sets}
          hasLogs={logs.length > 0}
          complete={complete}
          onClose={() => setOpen(null)}
          onTable={() => setOpen('table')}
          onNote={() => setOpen('note')}
          onStepCycle={() => {
            const i = LOAD_STEPS.indexOf(ex.loadStep)
            void save(() => updateExercise(db, ex.id, { loadStep: LOAD_STEPS[(i + 1) % LOAD_STEPS.length] }))
          }}
          onExtra={() => {
            workout.setExtra(ex.id, true)
            setOpen(null)
          }}
          onRemoveLast={() =>
            void save(
              () => removeSet(db, logs[logs.length - 1].id),
              () => {
                setOpen(null)
                toast.show({ text: 'Série removida' })
              },
            )
          }
          onSkip={() => {
            setOpen(null)
            goNext()
          }}
        />
      )}
      {open === 'table' && <SetTableSheet state={state} complete={complete} onClose={() => setOpen(null)} onFix={(log, i) => setOpen({ edit: log, n: i })} />}
      {open === 'note' && <NoteSheet value={ex.note ?? ''} onClose={() => setOpen(null)} onSave={(note) => save(() => updateExercise(db, ex.id, { note }))} />}
      {open && typeof open === 'object' && open.edit === 'current' && (
        <EditSetSheet
          title="Corrigir a meta"
          value={cur}
          lastMaxW={lastMaxW}
          onClose={() => setOpen(null)}
          onSave={(v) => {
            workout.setOverride(v)
            return true
          }}
        />
      )}
      {open && typeof open === 'object' && open.edit !== 'current' && (
        <EditSetSheet
          title={`Corrigir série ${open.n}`}
          value={valueOf(open.edit)}
          lastMaxW={lastMaxW}
          onClose={() => setOpen(null)}
          onSave={(v) => {
            const id = (open.edit as SetLog).id
            return save(
              () => correctSet(db, id, v),
              () => toast.show({ text: 'Série corrigida' }),
            )
          }}
          onRemove={() => {
            const id = (open.edit as SetLog).id
            return save(
              () => removeSet(db, id),
              () => toast.show({ text: 'Série removida' }),
            )
          }}
        />
      )}
    </div>
  )
}

function NoteSheet({ value, onSave, onClose }: { value: string; onSave: (note: string) => Promise<boolean>; onClose: () => void }) {
  const [note, setNote] = useState(value)
  return (
    <Sheet open title="Observação" onClose={onClose}>
      <textarea className="f" aria-label="Observação" maxLength={120} placeholder="Ex.: banco na marca 3, pegada média" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button onClick={async () => (await onSave(note)) && onClose()}>Salvar</Button>
    </Sheet>
  )
}
