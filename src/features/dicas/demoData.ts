// Dados de exemplo do Progresso, só durante as dicas da primeira visita (FR-004).
import type { Rank } from '../../core/belts'
import { stateOf, type ExerciseTrend } from '../../core/trends'

const t = (name: string, letter: string, history: number[], stall = 0): ExerciseTrend => {
  const last = history[history.length - 1]
  const base = history[Math.max(0, history.length - 5)]
  const change = ((last - base) / base) * 100
  return {
    exerciseRef: `lib:demo-${name}`, name, letter, history, change, state: stateOf(change), stall,
    best: { w: Math.round(last / 1.27 / 2.5) * 2.5, r: 8 }, bestE1rm: Math.max(...history),
  }
}

export const DEMO_TRENDS: ExerciseTrend[] = [
  t('Supino reto', 'A', [70, 71, 72.5, 73, 74.5, 75, 76.5, 78]),
  t('Agachamento', 'C', [95, 97, 98, 100, 101, 103, 104, 106]),
  t('Remada curvada', 'B', [70, 71, 71.5, 72, 73, 74, 74.5, 76]),
  t('Desenvolvimento', 'A', [45, 45.5, 46, 46.5, 47, 48, 48.5, 49]),
  t('Rosca direta', 'B', [36, 36, 36.2, 36, 36.1, 36, 36.1, 36], 5),
  t('Leg press', 'C', [180, 182, 181, 180, 179, 176, 174, 171]),
  t('Puxada frontal', 'B', [62, 62.5, 62.4, 62.6, 62.5, 62.6, 62.4, 62.5]),
]

export const DEMO_RANK: Rank = { points: 58, streak: 6, bonus: true }
export const DEMO_MONTH = { sessions: 12, records: 5 }
