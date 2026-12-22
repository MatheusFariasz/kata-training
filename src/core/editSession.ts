// Corrigir ou apagar um treino salvo (Feature 2, US2): marcas de recorde, dia, completo e faixa.
import { beltOf, rankOf, type Belt } from './belts'
import { e1rm, isRecord } from './records'
import { isSessionComplete } from './summary'
import type { PlannedSets, RecordKind, Session, SetLog } from './types'

const byDate = (a: Session, b: Session) => a.localDate.localeCompare(b.localDate) || a.startedAt.localeCompare(b.startedAt)
const byOrder = (a: SetLog, b: SetLog) => a.position - b.position || a.loggedAt.localeCompare(b.loggedAt)

/**
 * Refaz as marcas de um exercício em ordem de data, com a mesma regra do registro: o recorde vem dos
 * treinos anteriores e corre dentro do treino; no primeiro treino do exercício nada é recorde.
 * Quem continua recorde mantém o tipo; quem passa a ser vira surpresa. Devolve só o que muda.
 */
export function markChanges(sessions: readonly Session[], logs: readonly SetLog[]): { id: string; recordKind: RecordKind }[] {
  const out: { id: string; recordKind: RecordKind }[] = []
  let best = 0
  for (const s of sessions.filter((x) => x.status === 'done' && !x.deletedAt).sort(byDate)) {
    const before = best
    const running = new Map<string, number>()
    for (const l of logs.filter((x) => x.sessionId === s.id && !x.deletedAt && !x.isWarmup).sort(byOrder)) {
      const now = running.get(l.fichaExerciseId) ?? before
      const record = before > 0 && isRecord({ w: l.weightKg, r: l.reps }, now)
      const kind: RecordKind = !record ? 'none' : l.recordKind === 'none' ? 'surprise' : l.recordKind
      if (kind !== l.recordKind) out.push({ id: l.id, recordKind: kind })
      const v = e1rm(l.weightKg, l.reps)
      running.set(l.fichaExerciseId, Math.max(now, v))
      best = Math.max(best, v)
    }
  }
  return out
}

const utcDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000

/** Muda o dia mantendo hora e duração; início, fim e séries andam juntos (Última vez e CSV ordenam por eles). */
export function moveSession(session: Session, logs: readonly SetLog[], date: string): { session: Session; logs: SetLog[] } {
  const start = new Date(session.startedAt)
  const moved = new Date(start)
  moved.setDate(moved.getDate() + utcDay(date) - utcDay(session.localDate))
  const delta = moved.getTime() - start.getTime()
  const shift = (iso: string) => new Date(Date.parse(iso) + delta).toISOString()
  return {
    session: { ...session, localDate: date, startedAt: shift(session.startedAt), finishedAt: session.finishedAt && shift(session.finishedAt) },
    logs: logs.map((l) => ({ ...l, loggedAt: shift(l.loggedAt) })),
  }
}

/**
 * Completo depois de mudar as séries. `done` = séries de trabalho por exercício; `current` = a ficha de hoje
 * (null se o treino não existe mais), usada só nos treinos antigos, que não guardam o previsto.
 */
export function completeAfterEdit(session: Session, done: Record<string, number>, current: readonly PlannedSets[] | null): boolean {
  let planned: readonly PlannedSets[] | null = session.planned ?? null
  if (!planned && current && Object.keys(done).every((id) => current.some((e) => e.id === id))) planned = current
  if (!planned) return session.complete
  return isSessionComplete(planned.map((p) => ({ planned: p.sets, done: done[p.id] ?? 0 })))
}

export interface DeleteImpact {
  /** Séries com marca de recorde neste treino. */
  records: number
  /** A faixa depois de apagar, só se ela ou o grau baixar. */
  belt: Belt | null
}

export function deleteImpact(sessions: readonly Session[], logs: readonly SetLog[], id: string, today: string): DeleteImpact {
  const before = beltOf(rankOf(sessions, today).points)
  const after = beltOf(rankOf(sessions.filter((s) => s.id !== id), today).points)
  return {
    records: logs.filter((l) => l.sessionId === id && !l.deletedAt && l.recordKind !== 'none').length,
    belt: after.index !== before.index || after.grau !== before.grau ? after : null,
  }
}
