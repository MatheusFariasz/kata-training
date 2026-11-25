// Tendência de cada exercício (FR-045, FR-046; data-model.md › Tendência do exercício).
// 1RM de Epley por sessão, nas últimas 8; a variação compara a última com a de 4 sessões antes.
// ≥ +2% subindo; > −1% igual; abaixo, caiu. "Parado" = igual há 3 sessões ou mais.
import { e1rm } from './records'
import type { Session, SetLog, SetValue } from './types'

export type TrendState = 'up' | 'flat' | 'down'

export const LAST_SESSIONS = 8
const COMPARE_BACK = 4
const FLAT_BAND = 1 // % para considerar "igual" entre duas sessões

export interface ExerciseTrend {
  exerciseRef: string
  name: string
  /** Letra do treino da última vez. */
  letter: string
  /** 1RM estimado das últimas sessões (até 8), da mais antiga para a mais nova. */
  history: number[]
  /** Variação em % (última contra 4 sessões antes, ou a primeira se houver menos). */
  change: number
  state: TrendState
  /** Sessões seguidas, no fim, sem mudança (±1%). */
  stall: number
  /** Recorde: a melhor série de todas. */
  best: SetValue
  bestE1rm: number
}

export const stateOf = (change: number): TrendState => (change >= 2 ? 'up' : change > -1 ? 'flat' : 'down')

/** Só exercícios com carga e pelo menos 2 sessões concluídas entram. */
export function trends(sessions: readonly Session[], logs: readonly SetLog[]): ExerciseTrend[] {
  const done = new Map(sessions.filter((s) => s.status === 'done' && !s.deletedAt).map((s) => [s.id, s]))
  const byRef = new Map<string, SetLog[]>()
  for (const l of logs) {
    if (l.deletedAt || l.isWarmup || l.weightKg <= 0 || !done.has(l.sessionId)) continue
    byRef.set(l.exerciseRef, [...(byRef.get(l.exerciseRef) ?? []), l])
  }
  const out: ExerciseTrend[] = []
  for (const [ref, list] of byRef) {
    const perSession = new Map<string, { when: string; top: number; name: string; letter: string }>()
    for (const l of list) {
      const s = done.get(l.sessionId)!
      const v = e1rm(l.weightKg, l.reps)
      const cur = perSession.get(s.id)
      if (!cur || v > cur.top) perSession.set(s.id, { when: s.finishedAt ?? s.startedAt, top: v, name: l.exerciseName, letter: s.letter })
    }
    const ordered = [...perSession.values()].sort((a, b) => a.when.localeCompare(b.when))
    if (ordered.length < 2) continue
    const history = ordered.slice(-LAST_SESSIONS).map((x) => Math.round(x.top * 10) / 10)
    const last = history[history.length - 1]
    const base = history[Math.max(0, history.length - 1 - COMPARE_BACK)]
    const change = base ? ((last - base) / base) * 100 : 0
    let stall = 1
    for (let i = history.length - 1; i > 0 && Math.abs(history[i] - history[i - 1]) / history[i - 1] * 100 < FLAT_BAND; i--) stall++
    const bestLog = list.reduce((a, b) => (e1rm(b.weightKg, b.reps) > e1rm(a.weightKg, a.reps) ? b : a))
    const newest = ordered[ordered.length - 1]
    out.push({
      exerciseRef: ref,
      name: newest.name,
      letter: newest.letter,
      history,
      change,
      state: stateOf(change),
      stall: stall >= 2 ? stall : 0,
      best: { w: bestLog.weightKg, r: bestLog.reps },
      bestE1rm: e1rm(bestLog.weightKg, bestLog.reps),
    })
  }
  return out
}

export const FLAT_TIPS = [
  'Tente +1 repetição só na última série.',
  'Troque a faixa para 6–8 por 3 semanas e volte.',
  'Descanse 30 s a mais antes dele e veja se destrava.',
]

export interface Groups {
  attention: ExerciseTrend[]
  up: ExerciseTrend[]
  flat: ExerciseTrend[]
}

/** "Precisa de atenção" (caiu, ou igual há 3+), "Subindo" (maior primeiro) e "Igual". */
export function groups(list: readonly ExerciseTrend[]): Groups {
  const attention = list.filter((t) => t.state === 'down' || (t.state === 'flat' && t.stall >= 3)).sort((a, b) => a.change - b.change)
  const up = list.filter((t) => t.state === 'up').sort((a, b) => b.change - a.change)
  const flat = list.filter((t) => !attention.includes(t) && !up.includes(t))
  return { attention, up, flat }
}

/** Dica de "Precisa de atenção". */
export const attentionTip = (t: ExerciseTrend, i: number): string =>
  t.state === 'down' ? 'Caiu. Tire 10% da carga e suba de novo' : `Igual há ${t.stall} treinos. ${FLAT_TIPS[i % FLAT_TIPS.length]}`

/** Recomendação da folha do exercício. */
export const recommendation = (t: ExerciseTrend): string =>
  t.state === 'up' ? 'Subindo. Siga a meta do app.' : t.state === 'down' ? 'Caiu nas últimas sessões. Tire 10% da carga e suba de novo.' : `Está igual. ${FLAT_TIPS[0]}`

/** Frase do mês pela média das variações. */
export function monthPhrase(list: readonly ExerciseTrend[]): { text: string; avg: number } {
  const avg = list.length ? list.reduce((a, t) => a + t.change, 0) / list.length : 0
  const text = avg >= 2 ? 'Você está mais forte que no mês passado' : avg > -1 ? 'Você manteve a força este mês' : 'Sua força caiu um pouco este mês'
  return { text, avg }
}
