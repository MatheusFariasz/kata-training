// Progresso (US8, FR-045 a FR-048): frase do mês, faixa e exercícios por tendência.
// Na primeira visita, as dicas usam dados de exemplo e a tela volta aos reais ao terminar.
import { useState } from 'react'
import { useDb } from '../../app/DbContext'
import { beltOf, beltTitle, rankOf, type Rank } from '../../core/belts'
import { localDate } from '../../core/ficha'
import { fmtPct } from '../../core/summary'
import { fmtSet } from '../../core/progression'
import { attentionTip, groups, monthPhrase, trends, type ExerciseTrend } from '../../core/trends'
import { MESES } from '../../core/week'
import type { KataDb } from '../../data/db'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Belt } from '../../ui/Belt'
import { ErrorState } from '../../ui/ErrorState'
import { Sparkline } from '../../ui/Sparkline'
import { Coach } from '../dicas/Coach'
import { DEMO_MONTH, DEMO_RANK, DEMO_TRENDS } from '../dicas/demoData'
import { BeltInfoSheet } from './BeltInfoSheet'
import { ExerciseTrendSheet } from './ExerciseTrendSheet'
import './progresso.css'

interface ProgressView {
  trends: ExerciseTrend[]
  rank: Rank
  month: { sessions: number; records: number }
}

async function loadProgress(db: KataDb): Promise<ProgressView> {
  const sessions = await db.sessions.filter((s) => s.status === 'done' && !s.deletedAt).toArray()
  const logs = await db.setLogs.filter((l) => !l.deletedAt && !l.isWarmup).toArray()
  const today = localDate()
  const month = today.slice(0, 7)
  const monthSessions = sessions.filter((s) => s.localDate.startsWith(month))
  const ids = new Set(monthSessions.map((s) => s.id))
  const records = new Set(logs.filter((l) => ids.has(l.sessionId) && l.recordKind !== 'none').map((l) => l.sessionId)).size
  return { trends: trends(sessions, logs), rank: rankOf(sessions, today), month: { sessions: monthSessions.length, records } }
}

export function ProgressoPage() {
  const db = useDb()
  const live = useLiveQuery(() => loadProgress(db), [db])
  const [demo, setDemo] = useState(false)
  const [more, setMore] = useState(false)
  const [flatOpen, setFlatOpen] = useState(false)
  const [info, setInfo] = useState(false)
  const [sheet, setSheet] = useState<ExerciseTrend | null>(null)

  const head = (
    <div className="ptop">
      <div>
        <h1>Progresso</h1>
        <small>Você está evoluindo?</small>
      </div>
    </div>
  )
  if (live.status === 'loading') return <div className="page prog" aria-busy="true">{head}</div>
  if (live.status === 'error')
    return (
      <div className="page prog">
        {head}
        <ErrorState onRetry={live.retry} />
      </div>
    )

  const view: ProgressView = demo ? { trends: DEMO_TRENDS, rank: DEMO_RANK, month: DEMO_MONTH } : live.data
  const { rank } = view
  const b = beltOf(rank.points)
  const nextLabel = b.grau < 3 || !b.next ? 'próximo grau' : `faixa ${b.next.name.toLowerCase()}`
  const perTreino = rank.bonus ? 1.5 : 1
  const toNext = Math.ceil(b.toNextGrau / perTreino)

  const beltCard = (
    <button type="button" className="card beltc" data-tip="faixa" onClick={() => setInfo(true)}>
      <span className="bt">
        <span className="lbl">Sua faixa</span>
        <span className="link">Como funciona ›</span>
      </span>
      <Belt index={b.index} grau={b.grau} />
      <h2>{beltTitle(b)}</h2>
      <span className="meter" aria-hidden="true">
        <i style={{ width: `${b.progress * 100}%` }} />
      </span>
      <span className="mu small">
        {rank.points
          ? b.toNextGrau
            ? `Faltam ${toNext} ${toNext === 1 ? 'treino completo' : 'treinos completos'} para o ${nextLabel}`
            : 'Você chegou ao último grau.'
          : 'Seu primeiro treino completo já conta.'}
        {rank.streak ? ` · ${rank.streak} ${rank.streak === 1 ? 'semana seguida' : 'semanas seguidas'}` : ''}
        {rank.bonus ? ' · bônus ×1,5' : ''}
      </span>
    </button>
  )

  const g = groups(view.trends)
  const phrase = monthPhrase(view.trends)
  const row = (t: ExerciseTrend, i: number, tip: boolean) => (
    <button key={t.exerciseRef} type="button" className="prow" onClick={() => setSheet(t)}>
      <span className="tx">
        <b>{t.name}</b>
        <small>{tip ? attentionTip(t, i) : `${fmtSet(t.best)} · treino ${t.letter}`}</small>
      </span>
      <Sparkline values={t.history} state={t.state} label={`${t.name}: ${t.state === 'up' ? 'subindo' : t.state === 'down' ? 'caiu' : 'igual'}`} />
      <span className={`pill2 ${t.state}`}>{t.state === 'flat' ? 'igual' : fmtPct(t.change)}</span>
    </button>
  )

  return (
    <div className="page prog">
      {head}
      {demo && (
        <div className="demo" data-tip="demo">
          Exemplo do tutorial. Seus dados aparecem depois.
        </div>
      )}
      {!view.trends.length ? (
        <>
          {beltCard}
          <div className="card">
            <p className="mu">Ainda sem treinos para comparar. Depois de duas vezes no mesmo exercício, a curva dele aparece aqui.</p>
          </div>
        </>
      ) : (
        <>
          <div className="card mcard" data-tip="frase">
            <span className="lbl">{MESES[new Date().getMonth()]}</span>
            <h2>{phrase.text}</h2>
            <span className="mu small">
              {view.month.sessions} {view.month.sessions === 1 ? 'treino' : 'treinos'} · {view.month.records}{' '}
              {view.month.records === 1 ? 'recorde' : 'recordes'} · força média{' '}
              <b className={phrase.avg >= 0 ? 'up' : 'down'}>{fmtPct(phrase.avg)}</b>
            </span>
          </div>
          {beltCard}
          <div className="card grp" data-tip="grupos">
            {g.attention.length > 0 && (
              <>
                <div className="gh">
                  <span>Precisa de atenção</span>
                  <small>{g.attention.length}</small>
                </div>
                {g.attention.map((t, i) => row(t, i, true))}
              </>
            )}
            <div className={`gh${g.attention.length ? ' sep' : ''}`}>
              <span>Subindo</span>
              <small>{g.up.length}</small>
            </div>
            {g.up.slice(0, more ? undefined : 3).map((t, i) => row(t, i, false))}
            {g.up.length > 3 && (
              <button type="button" className="gh more" onClick={() => setMore(!more)}>
                {more ? 'Mostrar menos' : `Ver os outros ${g.up.length - 3}`}
              </button>
            )}
            <button type="button" className="gh sep" aria-expanded={flatOpen} onClick={() => setFlatOpen(!flatOpen)}>
              <span>Igual</span>
              <small>
                {g.flat.length} {flatOpen ? '▴' : '▾'}
              </small>
            </button>
            {flatOpen && g.flat.map((t, i) => row(t, i, false))}
          </div>
        </>
      )}
      {info && <BeltInfoSheet points={rank.points} onClose={() => setInfo(false)} />}
      {sheet && <ExerciseTrendSheet t={sheet} onClose={() => setSheet(null)} />}
      <Coach screen="prog" onStart={() => setDemo(true)} onDone={() => setDemo(false)} />
    </div>
  )
}
