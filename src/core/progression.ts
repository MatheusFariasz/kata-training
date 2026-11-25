// Progressão dupla por série (FR-022): cada série olha a mesma série da última vez.
// No topo da faixa com carga, a carga sobe um passo e as reps voltam ao mínimo; senão, +1 rep.
// Sem carga (peso do corpo), sempre +1 rep. O teto anti-recorde (FR-023) entra na US2.
import type { SetValue } from './types'

export interface RuleCfg {
  /** Mínimo da faixa de reps. */
  lo: number
  /** Topo da faixa. */
  hi: number
  /** Passo de carga em kg. */
  step: number
}

export interface Target extends SetValue {
  /** A carga sobe nesta série. */
  up: boolean
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Meta de uma série a partir da mesma série da última vez. */
export function nextTarget(last: SetValue, cfg: RuleCfg): Target {
  if (last.w > 0 && last.r >= cfg.hi) return { w: round2(last.w + cfg.step), r: cfg.lo, up: true }
  if (last.w > 0) return { w: last.w, r: Math.min(cfg.hi, Math.floor(last.r) + 1), up: false }
  return { w: 0, r: last.r + 1, up: false }
}

/** Uma meta para cada série feita da última vez (aceita pirâmide). */
export const planSession = (last: readonly SetValue[], cfg: RuleCfg): Target[] => last.map((s) => nextTarget(s, cfg))

/** Uma meta para cada série da ficha; sobrando séries, repete a última. Primeira vez = []. */
export function planFor(last: readonly SetValue[], cfg: RuleCfg, sets: number): Target[] {
  if (!last.length) return []
  return Array.from({ length: sets }, (_, i) => nextTarget(last[Math.min(i, last.length - 1)], cfg))
}

/**
 * Meta da série i durante o treino. Se a pessoa mudou a carga na série anterior, a diferença
 * passa para esta. Série extra repete a última meta do plano. A carga nunca fica negativa.
 */
export function targetAt(plan: readonly Target[], done: readonly SetValue[], i: number): Target {
  const base = { ...plan[Math.min(i, plan.length - 1)] }
  if (i > 0 && done.length >= i) {
    const prev = plan[Math.min(i - 1, plan.length - 1)]
    base.w = Math.max(0, round2(base.w + (done[i - 1].w - prev.w)))
  }
  return base
}

/** Meta da série i, inclusive na primeira vez (sem carga, mínimo da faixa; depois repete a anterior). */
export function targetFor(last: readonly SetValue[], cfg: RuleCfg, sets: number, done: readonly SetValue[], i: number): Target {
  if (last.length) return targetAt(planFor(last, cfg, sets), done, i)
  const prev = i > 0 ? done[i - 1] : undefined
  return prev ? { w: prev.w, r: prev.r, up: false } : { w: 0, r: cfg.lo, up: false }
}

/** A meta do dia numa frase (card "Hoje" e lista do treino). */
export function goalPhrase(plan: readonly Target[], fresh: boolean): string {
  if (fresh || !plan.length) return 'Primeira vez: toque no número e ajuste'
  const up = plan.filter((p) => p.up).length
  if (up === plan.length) return 'Subir carga em todas'
  if (up) return `Subir carga em ${up} série${up > 1 ? 's' : ''}, +1 rep nas outras`
  return 'Meta: +1 repetição'
}

/** "60×9", ou só "12" sem carga. */
export const fmtSet = (s: SetValue): string => (s.w ? `${String(Math.round(s.w * 10) / 10).replace('.', ',')}×` : '') + s.r
