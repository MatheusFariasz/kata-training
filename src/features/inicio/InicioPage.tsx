// Início (US6, FR-009 a FR-012): data, "N de M na semana", saudação, frase do dia, card "Hoje"
// e a fila da semana. Tocar num próximo da fila troca o de hoje (bloqueado com treino em andamento).
import { useContext, useEffect, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import { fmtSet } from '../../core/progression'
import { quoteOfDay } from '../../core/quotes'
import { greeting, longDate, shortDate, weekStart } from '../../core/week'
import { localDate } from '../../core/ficha'
import { letterOf, type Treino } from '../../core/types'
import { updateProfile } from '../../data/repos/profile'
import { startSession } from '../../data/repos/sessions'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { vibrate } from '../../ui/sound'
import { TagSeal } from '../../ui/TagSeal'
import { treinoColorVar } from '../../ui/theme'
import { toast } from '../../ui/Toast'
import { Coach } from '../dicas/Coach'
import { isComplete, reachOf } from '../treino/queries'
import { LeafDrift } from './LeafDrift'
import { loadHome } from './queries'
import './inicio.css'

const BLOCKED = 'Termine o treino atual antes de trocar'

export function InicioPage() {
  const db = useDb()
  const navigate = useNavigate()
  const guard = useContext(GuardContext)
  const live = useLiveQuery(() => loadHome(db), [db])
  const [starting, setStarting] = useState(false)
  // Sem perfil no aparelho ainda, a troca de hoje fica só nesta tela.
  const [localPick, setLocalPick] = useState<string | null>(null)

  // A guarda de /treino só libera quando vê o treino em andamento.
  useEffect(() => {
    if (starting && guard.inProgress) navigate('/treino')
  }, [starting, guard.inProgress, navigate])

  if (live.status === 'loading') return <div className="page home" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page home">
        <ErrorState onRetry={live.retry} />
      </div>
    )
  const { ficha, profile, week: w, today: exs, minutes, lastDate, extraNext } = live.data
  const now = new Date()
  const first = profile?.name?.split(' ')[0]
  const quote = quoteOfDay(now)
  const showQuote = profile?.quotes ?? true

  // Troca local enquanto o perfil não chegou
  let today = w.today
  let next = w.next
  const local = localPick && !w.inProgress ? next.find((t) => t.id === localPick) : undefined
  if (local && today) {
    next = [today, ...next.filter((t) => t !== local)].sort((a, b) => a.position - b.position)
    today = local
  }

  const start = (treinoId: string, countsInQueue = true) =>
    void save(async () => {
      await startSession(db, treinoId, { countsInQueue })
      setStarting(true)
    })

  const pick = (t: Treino) => {
    if (w.inProgress) return toast.show({ text: BLOCKED })
    void save(async () => {
      if (profile) await updateProfile(db, { todayPick: { weekStart: weekStart(localDate()), treinoId: t.id } })
      else setLocalPick(t.id)
      vibrate(10, profile?.vibration ?? true)
      toast.show({ text: `Hoje: ${letterOf(t.position)} · ${t.name}` })
    })
  }

  const prs = exs.filter((s) => reachOf(s)).length
  const running = w.inProgress && today && w.inProgress.treinoId === today.id
  const doneCount = exs.filter((s) => isComplete(s)).length

  return (
    <div className="page home">
      <LeafDrift />
      <div className="hh">
        <span className="dl">
          <span>{longDate(now)}</span>
          <span>
            {w.done.length} de {w.total} na semana
          </span>
        </span>
        <h1>
          {greeting(now.getHours())}
          {first ? `, ${first}` : ''}
        </h1>
      </div>
      <div className="hline" aria-hidden="true" />
      {showQuote && (
        <figure className="quote">
          <span className="qm" aria-hidden="true">
            “
          </span>
          <span>
            <blockquote>
              <p>{quote[0]}</p>
            </blockquote>
            <figcaption>{quote[1]} · frase do dia</figcaption>
          </span>
        </figure>
      )}

      {!today ? (
        <section className="hero" data-tip="hoje" aria-label="Hoje">
          <small>Semana completa</small>
          <h2>
            {w.done.length} de {w.total} treinos feitos
          </h2>
          <p>Todos os treinos da ficha foram feitos. Descanso também é treino.</p>
          <Button variant="ghost" className="quiet" onClick={() => extraNext && start(extraNext.id, false)}>
            Treinar mesmo assim
          </Button>
        </section>
      ) : !exs.length ? (
        <section className="hero grow" data-tip="hoje" aria-label="Hoje">
          <small>
            Treino {letterOf(today.position)} · {today.name}
          </small>
          <h2>Sem exercícios ainda</h2>
          <p>Monte este treino em Fichas para começar.</p>
          <Button onClick={() => navigate(`/fichas/${today.id}`)}>Ir para Fichas</Button>
        </section>
      ) : (
        <section className="hero grow" data-tip="hoje" aria-label="Hoje">
          <div className="row sp">
            <small>Hoje · {ficha?.name}</small>
            <TagSeal letter={letterOf(today.position)} color={today.color} />
          </div>
          <h2>
            {letterOf(today.position)} · {today.name}
          </h2>
          <p>
            {exs.length} exercícios · cerca de {minutes} min · {lastDate ? `último: ${shortDate(lastDate)}` : 'primeira vez'}
          </p>
          {prs > 0 && (
            <span className="sunchip">
              <i aria-hidden="true" />
              {prs} {prs > 1 ? 'recordes' : 'recorde'} ao alcance hoje
            </span>
          )}
          <div className="hexl">
            {exs.map((s) => {
              const ok = running && isComplete(s)
              const p = s.plan[0]
              return (
                <div key={s.ex.id} className={`hx${ok ? ' ok' : ''}`}>
                  <span>
                    {reachOf(s) && <i className="sd" role="img" aria-label="Recorde ao alcance" />}
                    {s.ex.name}
                  </span>
                  <span className="n">{ok ? 'feito' : p ? `${fmtSet(p)}${p.up ? ' ↑' : ''}` : 'primeira vez'}</span>
                </div>
              )
            })}
          </div>
          <Button onClick={() => (running ? navigate('/treino') : start(today.id))}>
            {running ? `Retomar treino · ${doneCount}/${exs.length}` : 'Começar treino'}
          </Button>
        </section>
      )}

      <div className="week" data-tip="semana" role="list" aria-label="Semana">
        {w.done.map((t) => (
          <div key={t.id} className="d ok" role="listitem">
            <TagSeal letter={letterOf(t.position)} color={t.color} small />
            <small>feito</small>
          </div>
        ))}
        {today && (
          <div className="d now" role="listitem" style={{ '--tc': treinoColorVar(today.color) } as CSSProperties}>
            <TagSeal letter={letterOf(today.position)} color={today.color} small />
            <small>hoje</small>
          </div>
        )}
        {next.map((t) => (
          <div key={t.id} className="dli" role="listitem">
            <button type="button" className="d" aria-label={`${letterOf(t.position)} próximo, treinar ${letterOf(t.position)} hoje`} onClick={() => pick(t)}>
              <TagSeal letter={letterOf(t.position)} color={t.color} small />{' '}
              <small>próximo</small>
            </button>
          </div>
        ))}
      </div>
      {next.length > 0 && <div className="whint">Quer outro treino hoje? Toque nele.</div>}
      <Coach screen="home" />
    </div>
  )
}
