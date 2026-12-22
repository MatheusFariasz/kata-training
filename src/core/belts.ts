// Faixa (FR-047, FR-048; data-model.md › Pontos da faixa, Faixa e grau).
// 1 ponto por treino completo, 0,5 por qualquer outro treino salvo; ×1,5 quando a sequência de semanas
// completas já terminadas antes da semana do treino é 4 ou mais. Pular uma semana zera a sequência.
// Ficar sem treinar não baixa a faixa. Ela vem dos treinos que existem: apagar ou corrigir um treino salvo
// recalcula os pontos e pode baixá-la (Feature 2, FR-031).
import { weekStart } from './week'
import type { Session } from './types'

export const BELTS = [
  { name: 'Branca', color: '#F2EEE3', points: 0 },
  { name: 'Amarela', color: '#E7C33A', points: 8 },
  { name: 'Laranja', color: '#E08A2C', points: 24 },
  { name: 'Verde', color: '#3E7A55', points: 50 },
  { name: 'Azul', color: '#2F5F8F', points: 90 },
  { name: 'Marrom', color: '#6B4A2E', points: 150 },
  { name: 'Preta', color: '#1A1A1A', points: 240 },
] as const

/** Depois da preta, um grau a cada 50 pontos, até 4. */
export const BLACK_GRAU_POINTS = 50
export const BONUS_WEEKS = 4
export const BONUS = 1.5

export function sessionPoints({ complete, streakWeeks }: { complete: boolean; streakWeeks: number }): number {
  return (complete ? 1 : 0.5) * (streakWeeks >= BONUS_WEEKS ? BONUS : 1)
}

export interface Belt {
  index: number
  name: string
  color: string
  /** 0 a 3 nas faixas; 0 a 4 na preta. */
  grau: number
  /** Treinos completos (1 ponto cada) que faltam para o próximo grau; 0 no último. */
  toNextGrau: number
  /** 0 a 1 até o próximo grau. */
  progress: number
  /** A próxima faixa, ou null na preta. */
  next: (typeof BELTS)[number] | null
}

export function beltOf(pointsIn: number): Belt {
  const pts = Math.max(0, pointsIn)
  let i = 0
  while (i < BELTS.length - 1 && pts >= BELTS[i + 1].points) i++
  const black = i === BELTS.length - 1
  const start = BELTS[i].points
  const q = black ? BLACK_GRAU_POINTS : (BELTS[i + 1].points - start) / 4
  const maxGrau = black ? 4 : 3
  const grau = Math.min(maxGrau, Math.floor((pts - start) / q))
  const last = black && grau === maxGrau
  const nextAt = start + (grau + 1) * q
  return {
    index: i,
    name: BELTS[i].name,
    color: BELTS[i].color,
    grau,
    toNextGrau: last ? 0 : Math.max(0, Math.ceil(nextAt - pts - 1e-9)),
    progress: last ? 1 : Math.min(1, Math.max(0, (pts - start - grau * q) / q)),
    next: black ? null : BELTS[i + 1],
  }
}

/** "Faixa verde · 2 graus" */
export const beltTitle = (b: Belt): string =>
  `Faixa ${b.name.toLowerCase()} · ${b.grau ? `${b.grau} ${b.grau === 1 ? 'grau' : 'graus'}` : 'sem grau'}`

/** Subiu de grau ou de faixa entre dois totais de pontos? */
export function beltUp(before: number, after: number): 'faixa' | 'grau' | null {
  const a = beltOf(before)
  const b = beltOf(after)
  if (b.index > a.index) return 'faixa'
  if (b.grau > a.grau) return 'grau'
  return null
}

const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(y, m - 1, d + n)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

/** Semana completa: treinos completos cobrindo todos os treinos da ficha (ficha_size da sessão). */
function weekComplete(list: readonly Session[]): boolean {
  const size = Math.max(...list.map((s) => s.fichaSize))
  return new Set(list.filter((s) => s.complete).map((s) => s.treinoId)).size >= size
}

export interface Rank {
  points: number
  /** Semanas completas seguidas (contando a atual se já completa). */
  streak: number
  /** O bônus vale para os treinos desta semana. */
  bonus: boolean
}

/** Pontos e sequência a partir dos treinos salvos. `today` é o dia local, AAAA-MM-DD. */
export function rankOf(sessions: readonly Session[], today: string): Rank {
  const done = sessions.filter((s) => s.status === 'done' && !s.deletedAt)
  const weeks = new Map<string, Session[]>()
  for (const s of done) weeks.set(weekStart(s.localDate), [...(weeks.get(weekStart(s.localDate)) ?? []), s])
  const complete = new Map([...weeks].map(([w, list]) => [w, weekComplete(list)]))
  const current = weekStart(today)

  /** Semanas completas seguidas que terminaram antes da semana `w`. */
  const streakBefore = (w: string) => {
    let n = 0
    for (let k = addDays(w, -7); complete.get(k); k = addDays(k, -7)) n++
    return n
  }

  let points = 0
  for (const s of done) points += sessionPoints({ complete: s.complete, streakWeeks: streakBefore(weekStart(s.localDate)) })
  const before = streakBefore(current)
  return {
    points: Math.round(points * 100) / 100,
    streak: before + (complete.get(current) ? 1 : 0),
    bonus: before >= BONUS_WEEKS,
  }
}
