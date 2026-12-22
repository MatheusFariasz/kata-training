// Histórico (US7, FR-043, FR-044): calendário do mês de segunda a domingo, resumo do mês,
// card do treino do dia e as séries de cada exercício. Rota /historico/:ano-:mes.
import { useState, type CSSProperties } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import {
  byDay,
  dayRecord,
  effortLabel,
  fmtTons,
  monthGrid,
  monthKey,
  monthSessions,
  monthSummary,
  monthTitle,
  parseMonth,
  sessionTags,
  shiftMonth,
  type DaySession,
} from '../../core/history'
import { localDate } from '../../core/ficha'
import { shortDate } from '../../core/week'
import type { KataDb } from '../../data/db'
import { useLiveQuery } from '../../data/useLiveQuery'
import { ErrorState } from '../../ui/ErrorState'
import { TagSeal } from '../../ui/TagSeal'
import { treinoColorVar } from '../../ui/theme'
import { Coach } from '../dicas/Coach'
import { DeleteSessionSheet } from './DeleteSessionSheet'
import { SessionSetsSheet } from './SessionSetsSheet'
import './historico.css'

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

async function loadMonth(db: KataDb, year: number, month: number): Promise<DaySession[]> {
  const key = monthKey(year, month)
  const sessions = await db.sessions.where('localDate').between(`${key}-01`, `${key}-31`, true, true).filter((s) => !s.deletedAt).toArray()
  const ids = sessions.map((s) => s.id)
  const logs = ids.length ? await db.setLogs.where('sessionId').anyOf(ids).toArray() : []
  return monthSessions(sessions, logs, year, month)
}

export function HistoricoPage() {
  const db = useDb()
  const navigate = useNavigate()
  const { mes } = useParams()
  const { year, month } = parseMonth(mes)
  // Ao voltar da edição, abre o dia do treino corrigido.
  const back = useLocation().state as { day?: number } | null
  const live = useLiveQuery(() => loadMonth(db, year, month), [db, year, month])
  const [sel, setSel] = useState<{ key: string; day: number; i: number } | null>(() => (typeof back?.day === 'number' ? { key: monthKey(year, month), day: back.day, i: Infinity } : null))
  const [open, setOpen] = useState<'sets' | 'delete' | null>(null)

  const go = (delta: number) => {
    const m = shiftMonth(year, month, delta)
    setSel(null)
    navigate(`/historico/${monthKey(m.year, m.month)}`)
  }

  const header = (summary: string) => (
    <>
      <div className="ptop">
        <div>
          <h1>Histórico</h1>
          <small>{summary}</small>
        </div>
      </div>
      <div className="mhead">
        <button type="button" aria-label="Mês anterior" onClick={() => go(-1)}>
          ‹
        </button>
        <b>{monthTitle(year, month)}</b>
        <button type="button" aria-label="Próximo mês" onClick={() => go(1)}>
          ›
        </button>
      </div>
    </>
  )

  if (live.status === 'loading')
    return (
      <div className="page" aria-busy="true">
        {header('')}
      </div>
    )
  if (live.status === 'error')
    return (
      <div className="page">
        {header('')}
        <ErrorState onRetry={live.retry} />
      </div>
    )

  const days = live.data
  const map = byDay(days)
  const grid = monthGrid(year, month)
  const key = monthKey(year, month)
  const today = localDate()
  const lastDay = days.length ? Number(days[days.length - 1].session.localDate.slice(8, 10)) : null
  const selDay = sel && sel.key === key && map.has(sel.day) ? sel.day : lastDay
  const list = selDay ? (map.get(selDay) ?? []) : []
  const idx = sel && sel.key === key && sel.day === selDay ? Math.min(sel.i, list.length - 1) : list.length - 1
  const current = list[idx]

  return (
    <div className="page">
      {header(monthSummary(days))}
      <div className="cal" data-tip="calendario" role="group" aria-label={`Calendário de ${monthTitle(year, month)}`}>
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="wd" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: grid.offset }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: grid.days }, (_, i) => {
          const day = i + 1
          const date = `${key}-${String(day).padStart(2, '0')}`
          const isToday = date === today
          const items = map.get(day)
          if (!items)
            return (
              <button key={day} type="button" disabled className={isToday ? 'today' : undefined} aria-current={isToday ? 'date' : undefined}>
                {day}
              </button>
            )
          const first = items[0].session
          const rec = dayRecord(items)
          const cls = ['has', rec !== 'none' && 'pr', rec === 'surprise' && 'rare', day === selDay && 'sel', isToday && 'today'].filter(Boolean).join(' ')
          const label = `${day}, treino ${items.map((d) => d.session.letter).join(' e ')}${rec === 'surprise' ? ', recorde surpresa' : rec === 'planned' ? ', recorde' : ''}`
          return (
            <button
              key={day}
              type="button"
              className={cls}
              style={{ '--tc': treinoColorVar(first.color) } as CSSProperties}
              aria-label={label}
              aria-pressed={day === selDay}
              aria-current={isToday ? 'date' : undefined}
              onClick={() => setSel({ key, day, i: items.length - 1 })}
            >
              {items.length > 1 ? items.map((d) => d.session.letter).join('') : first.letter}
              <small>{day}</small>
            </button>
          )
        })}
      </div>

      {current ? (
        <div className="card sess grow">
          {list.length > 1 && (
            <div className="sswitch" role="group" aria-label="Treinos do dia">
              {list.map((d, i) => (
                <button key={d.session.id} type="button" aria-pressed={i === idx} onClick={() => setSel({ key, day: selDay!, i })}>
                  Treino {d.session.letter}
                </button>
              ))}
            </div>
          )}
          <SessionCard d={current} onOpen={() => setOpen('sets')} />
        </div>
      ) : (
        <div className="card grow">
          <p className="mu">Nenhum treino neste mês.</p>
        </div>
      )}
      {open === 'sets' && current && (
        <SessionSetsSheet d={current} onClose={() => setOpen(null)} onEdit={() => navigate(`/historico/editar/${current.session.id}`)} onDelete={() => setOpen('delete')} />
      )}
      {open === 'delete' && current && <DeleteSessionSheet session={current.session} onClose={() => setOpen(null)} onDeleted={() => setOpen(null)} />}
      <Coach screen="hist" />
    </div>
  )
}

function SessionCard({ d, onOpen }: { d: DaySession; onOpen: () => void }) {
  const s = d.session
  const ef = effortLabel(s.effort)
  const tags = sessionTags(d)
  return (
    <>
      <div className="top">
        <TagSeal letter={s.letter} color={s.color} />
        <div className="ttl">
          <b>
            {s.letter} · {s.treinoName}
          </b>
          <span className="mu">
            {shortDate(s.localDate)}
            {d.minutes ? ` · ${d.minutes} min` : ''}
          </span>
        </div>
        {d.record !== 'none' && <span className={`rseal ${d.record === 'surprise' ? 'gold' : 'red'}`} role="img" aria-label={d.record === 'surprise' ? 'Recorde surpresa' : 'Recorde'} />}
      </div>
      <div className="nums">
        <div>
          <span className="n">{fmtTons(d.volume / 1000)} t</span>
          <small>volume</small>
        </div>
        <div>
          <span className="n">{d.sets.length}</span>
          <small>séries</small>
        </div>
        <div>
          <span className="n">{ef ? ef.split(' ')[0] : '–'}</span>
          <small>{ef ? ef.split(' ')[1] : 'esforço'}</small>
        </div>
      </div>
      {/* Antes das etiquetas e da nota: num dia cheio, continua à vista sem rolar o card */}
      <button type="button" className="link" onClick={onOpen}>
        Ver séries, editar ou apagar ›
      </button>
      {tags.length > 0 && (
        <div className="tags">
          {tags.map((t) => (
            <span key={t.text} className={`chip ${t.kind}`}>
              {t.text}
            </span>
          ))}
        </div>
      )}
      {s.note && <p className="snote">{s.note}</p>}
    </>
  )
}
