// Semana e fila do Início (FR-009 a FR-012; data-model.md › Fila da semana e treino de hoje).
// A semana vai de segunda a domingo pelo dia local; a fila segue a ordem da ficha menos os feitos
// da semana que contam na fila; o treino escolhido para hoje (today_pick) vai para a frente.
import type { Session, TodayPick, Treino } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Segunda-feira da semana do dia (AAAA-MM-DD). */
export function weekStart(localDate: string): string {
  const d = fromIso(localDate)
  const back = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - back)
  return toIso(d)
}

/** Domingo da semana. */
export function weekEnd(localDate: string): string {
  const d = fromIso(weekStart(localDate))
  d.setDate(d.getDate() + 6)
  return toIso(d)
}

export const inWeek = (date: string, today: string): boolean => date >= weekStart(today) && date <= weekEnd(today)

export interface WeekInput {
  /** Treinos da ficha em uso, não apagados. */
  treinos: readonly Treino[]
  /** Sessões da conta (o cálculo filtra as da semana). */
  sessions: readonly Session[]
  todayPick: TodayPick | null
  /** Dia local de hoje, AAAA-MM-DD. */
  today: string
}

export interface Week {
  /** Feitos na semana (que contam na fila), na ordem em que foram feitos. */
  done: Treino[]
  /** O treino de hoje: o em andamento, senão o primeiro da fila. null = semana completa. */
  today: Treino | null
  /** Os que faltam depois do de hoje, na ordem da ficha. */
  next: Treino[]
  /** Treino em andamento (Retomar). */
  inProgress: Session | null
  complete: boolean
  /** Total de treinos da ficha ("N de M na semana"). */
  total: number
}

const byPosition = (a: Treino, b: Treino) => a.position - b.position

export function week({ treinos, sessions, todayPick, today }: WeekInput): Week {
  const order = [...treinos].filter((t) => !t.deletedAt).sort(byPosition)
  const ids = new Set(order.map((t) => t.id))
  const live = sessions.filter((s) => !s.deletedAt)
  const doneSessions = live
    .filter((s) => s.status === 'done' && s.countsInQueue && ids.has(s.treinoId) && inWeek(s.localDate, today))
    .sort((a, b) => (a.finishedAt ?? a.startedAt).localeCompare(b.finishedAt ?? b.startedAt))
  const doneIds: string[] = []
  for (const s of doneSessions) if (!doneIds.includes(s.treinoId)) doneIds.push(s.treinoId)
  const done = doneIds.map((id) => order.find((t) => t.id === id)!)
  let queue = order.filter((t) => !doneIds.includes(t.id))

  const pick = todayPick && todayPick.weekStart === weekStart(today) ? queue.find((t) => t.id === todayPick.treinoId) : undefined
  if (pick) queue = [pick, ...queue.filter((t) => t !== pick)]

  const inProgress = live.find((s) => s.status === 'in_progress') ?? null
  const running = inProgress ? order.find((t) => t.id === inProgress.treinoId) : undefined
  if (running) queue = [running, ...queue.filter((t) => t !== running)]

  return {
    done,
    today: queue[0] ?? null,
    next: queue.slice(1),
    inProgress,
    complete: queue.length === 0 && order.length > 0,
    total: order.length,
  }
}

/**
 * "Treinar mesmo assim" com a semana completa (FR-012): o próximo da ordem da ficha depois do último
 * feito. Esse treino não conta na fila (counts_in_queue = false), então não mexe na semana seguinte.
 */
export function nextAfterComplete(treinos: readonly Treino[], sessions: readonly Session[]): Treino | null {
  const order = [...treinos].filter((t) => !t.deletedAt).sort(byPosition)
  if (!order.length) return null
  const last = sessions
    .filter((s) => s.status === 'done' && !s.deletedAt && order.some((t) => t.id === s.treinoId))
    .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt))[0]
  if (!last) return order[0]
  const i = order.findIndex((t) => t.id === last.treinoId)
  return order[(i + 1) % order.length]
}

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "Segunda, 24 de novembro" */
export const longDate = (d: Date): string => `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`

/** "seg, 17 nov" a partir de AAAA-MM-DD. */
export function shortDate(localDate: string): string {
  const d = fromIso(localDate)
  return `${DIAS_CURTOS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`
}

/** "Bom dia" até 12h, "Boa tarde" até 18h, depois "Boa noite". */
export const greeting = (hour: number): string => (hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite')
