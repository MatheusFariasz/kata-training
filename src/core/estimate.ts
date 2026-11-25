// Tempo estimado do treino no card "Hoje": média das últimas sessões concluídas do mesmo treino.
import type { Session } from './types'

export const DEFAULT_MINUTES = 55
const LAST_N = 5

/** Minutos, arredondados de 5 em 5; sem histórico, ~55 min. Ignora durações absurdas (> 4 h). */
export function estimateMinutes(sessions: readonly Session[], treinoId: string): number {
  const mins = sessions
    .filter((s) => s.treinoId === treinoId && s.status === 'done' && !s.deletedAt && s.finishedAt)
    .sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!))
    .slice(0, LAST_N)
    .map((s) => (Date.parse(s.finishedAt!) - Date.parse(s.startedAt)) / 60000)
    .filter((m) => m > 0 && m < 240)
  if (!mins.length) return DEFAULT_MINUTES
  const avg = mins.reduce((a, b) => a + b, 0) / mins.length
  return Math.max(5, Math.round(avg / 5) * 5)
}
