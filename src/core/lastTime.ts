// "Última vez" de um exercício (data-model.md › Valores calculados): séries de trabalho da sessão
// concluída mais recente com o mesmo exercise_ref, uma por posição. O exercício é a chave, não a ficha (FR-018a).
import type { Session, SetLog, SetValue } from './types'

export function lastTime(logs: readonly SetLog[], sessions: readonly Session[], exerciseRef: string): SetValue[] {
  const done = new Map(sessions.filter((s) => s.status === 'done' && !s.deletedAt).map((s) => [s.id, s]))
  const work = logs.filter((l) => l.exerciseRef === exerciseRef && !l.isWarmup && !l.deletedAt && done.has(l.sessionId))
  if (!work.length) return []
  const when = (id: string) => done.get(id)!.finishedAt ?? done.get(id)!.startedAt
  const latest = work.reduce((a, b) => (when(b.sessionId) > when(a.sessionId) ? b : a)).sessionId
  return work
    .filter((l) => l.sessionId === latest)
    .sort((a, b) => a.position - b.position || a.loggedAt.localeCompare(b.loggedAt))
    .map((l) => ({ w: l.weightKg, r: l.reps }))
}
