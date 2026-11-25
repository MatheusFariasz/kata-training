// Mês do Histórico (FR-043, FR-044): grade de segunda a domingo, resumo do mês e o card do dia.
import { MESES } from './week'
import type { Energy, PainSpot, RecordKind, Session, SetLog } from './types'

export interface MonthGrid {
  year: number
  /** 0–11 */
  month: number
  /** Casas vazias antes do dia 1 (segunda = 0). */
  offset: number
  days: number
}

export function monthGrid(year: number, month: number): MonthGrid {
  const first = new Date(year, month, 1)
  return { year, month, offset: (first.getDay() + 6) % 7, days: new Date(year, month + 1, 0).getDate() }
}

/** "2026-11" ⇄ { year, month } */
export const monthKey = (year: number, month: number): string => `${year}-${String(month + 1).padStart(2, '0')}`
export function parseMonth(key: string | undefined, fallback = new Date()): { year: number; month: number } {
  const m = key?.match(/^(\d{4})-(\d{2})$/)
  if (m && +m[2] >= 1 && +m[2] <= 12) return { year: +m[1], month: +m[2] - 1 }
  return { year: fallback.getFullYear(), month: fallback.getMonth() }
}
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month + delta, 1)
  return { year: d.getFullYear(), month: d.getMonth() }
}
export const monthTitle = (year: number, month: number): string => `${MESES[month]} ${year}`

export interface DaySession {
  session: Session
  /** Séries de trabalho, em ordem. */
  sets: SetLog[]
  volume: number
  record: RecordKind
  minutes: number | null
}

const recordOf = (sets: readonly SetLog[]): RecordKind =>
  sets.some((s) => s.recordKind === 'surprise') ? 'surprise' : sets.some((s) => s.recordKind === 'planned') ? 'planned' : 'none'

/** Treinos concluídos do mês, cada um com as séries, o volume e se teve recorde. */
export function monthSessions(sessions: readonly Session[], logs: readonly SetLog[], year: number, month: number): DaySession[] {
  const prefix = monthKey(year, month)
  return sessions
    .filter((s) => s.status === 'done' && !s.deletedAt && s.localDate.startsWith(prefix))
    .sort((a, b) => a.localDate.localeCompare(b.localDate) || (a.finishedAt ?? a.startedAt).localeCompare(b.finishedAt ?? b.startedAt))
    .map((session) => {
      const sets = logs
        .filter((l) => l.sessionId === session.id && !l.deletedAt && !l.isWarmup)
        .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
      const minutes = session.finishedAt ? Math.max(1, Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60000)) : null
      return { session, sets, volume: sets.reduce((t, l) => t + l.weightKg * l.reps, 0), record: recordOf(sets), minutes }
    })
}

/** "N treinos · X t · Y recordes" (Y = treinos com recorde, como no protótipo). */
export function monthSummary(days: readonly DaySession[]): string {
  const tons = days.reduce((t, d) => t + d.volume, 0) / 1000
  const recs = days.filter((d) => d.record !== 'none').length
  return `${days.length} ${days.length === 1 ? 'treino' : 'treinos'} · ${fmtTons(tons)} t · ${recs} ${recs === 1 ? 'recorde' : 'recordes'}`
}

export const fmtTons = (t: number): string => String(Math.round(t * 10) / 10).replace('.', ',')

/** Treinos de cada dia do mês (dois no mesmo dia ficam juntos). */
export function byDay(days: readonly DaySession[]): Map<number, DaySession[]> {
  const out = new Map<number, DaySession[]>()
  for (const d of days) {
    const day = Number(d.session.localDate.slice(8, 10))
    out.set(day, [...(out.get(day) ?? []), d])
  }
  return out
}

/** Marca do dia no calendário: dourado vence vermelho. */
export const dayRecord = (list: readonly DaySession[]): RecordKind =>
  list.some((d) => d.record === 'surprise') ? 'surprise' : list.some((d) => d.record === 'planned') ? 'planned' : 'none'

const EFFORT = ['leve', 'moderado', 'puxado', 'pesado', 'máximo']
/** "4/5 pesado" */
export const effortLabel = (e: number | null): string | null => (e ? `${e}/5 ${EFFORT[e - 1]}` : null)

const ENERGY: Record<Energy, string> = { cansado: 'Chegou cansado', normal: 'Energia normal', disposto: 'Chegou disposto' }
const PAIN: Record<PainSpot, string> = { ombro: 'ombro', cotovelo: 'cotovelo', lombar: 'lombar', joelho: 'joelho', outra: 'outra' }

/** Etiquetas do card: energia, dor e recorde surpresa. */
export function sessionTags(d: DaySession): { text: string; kind: 'energy' | 'pain' | 'surprise' }[] {
  const s = d.session
  return [
    ...(s.energy ? [{ text: ENERGY[s.energy], kind: 'energy' as const }] : []),
    ...(s.pain ?? []).map((p) => ({ text: `Dor: ${PAIN[p]}`, kind: 'pain' as const })),
    ...(d.record === 'surprise' ? [{ text: 'Recorde surpresa', kind: 'surprise' as const }] : []),
  ]
}

const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Séries de cada exercício: [["Supino reto", "60×10, 60×9"], …] na ordem do treino. */
export function setsByExercise(sets: readonly SetLog[]): [name: string, sets: string][] {
  const groups = new Map<string, { name: string; first: string; items: SetLog[] }>()
  for (const l of sets) {
    const g = groups.get(l.fichaExerciseId) ?? { name: l.exerciseName, first: l.loggedAt, items: [] }
    g.items.push(l)
    groups.set(l.fichaExerciseId, g)
  }
  return [...groups.values()]
    .sort((a, b) => a.first.localeCompare(b.first))
    .map((g) => [g.name, g.items.sort((a, b) => a.position - b.position).map((l) => (l.weightKg ? `${kg(l.weightKg)}×${l.reps}` : `${l.reps}`)).join(', ')])
}
