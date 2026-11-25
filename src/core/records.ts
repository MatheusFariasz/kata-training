// Recordes (FR-023, FR-034 a FR-037). O recorde de um exercício é o maior 1RM estimado
// por Epley (carga × (1 + reps/30)) entre as séries de trabalho com carga.
import type { RuleCfg } from './progression'
import type { RecordKind, SetValue } from './types'

/** Empate não é recorde: precisa passar por mais que isto (arredondamento). */
export const RECORD_TOLERANCE = 0.05

export const e1rm = (w: number, r: number): number => (w > 0 ? w * (1 + r / 30) : 0)

/** Passa do recorde `best`? Sem recorde anterior ou sem carga, não conta. */
export const isRecord = (s: SetValue, best: number): boolean => best > 0 && s.w > 0 && e1rm(s.w, s.r) > best + RECORD_TOLERANCE

/** A série com maior 1RM (ou null se nenhuma tem carga). */
export function bestSet(sets: readonly SetValue[]): SetValue | null {
  let top: SetValue | null = null
  for (const s of sets) if (s.w > 0 && (!top || e1rm(s.w, s.r) > e1rm(top.w, top.r))) top = { w: s.w, r: s.r }
  return top
}

const MAX_STEPS = 400

/**
 * O que o modo recorde preenche (FR-036): a meta, se já passa; senão o mínimo que passa,
 * partindo do recorde atual com +1 rep (se cabe na faixa) ou +1 passo de carga.
 */
export function recordSuggestion(target: SetValue, best: number, current: SetValue | null, cfg: RuleCfg): SetValue {
  if (isRecord(target, best)) return { w: target.w, r: target.r }
  const step = cfg.step > 0 ? cfg.step : 2.5
  const base = current ?? target
  if (current && current.r + 1 <= cfg.hi + 1 && isRecord({ w: current.w, r: current.r + 1 }, best)) return { w: current.w, r: current.r + 1 }
  let w = Math.max(base.w, step)
  for (let i = 0; i < MAX_STEPS && !isRecord({ w, r: base.r }, best); i++) w = Math.round((w + step) * 100) / 100
  return { w, r: base.r }
}

/**
 * Fora do modo recorde a meta não vem pronta para recorde (FR-023): se passaria, sugere
 * igualar a última vez; se nem isso serve, tira reps até não passar.
 */
export function safeTarget<T extends SetValue>(target: T, last: SetValue | null, best: number): T {
  if (!isRecord(target, best)) return target
  if (last && !isRecord(last, best) && last.w === target.w) return { ...target, w: last.w, r: last.r }
  let r = target.r
  if (last && !isRecord(last, best)) r = Math.max(1, Math.min(r, Math.floor((best / target.w - 1) * 30)))
  while (r > 1 && isRecord({ w: target.w, r }, best)) r--
  return { ...target, r }
}

/** Tipo gravado na série (data-model.md › set_logs.record_kind). */
export function recordKind(s: SetValue, best: number, o: { mode: boolean; warmup?: boolean }): RecordKind {
  if (o.warmup || !isRecord(s, best)) return 'none'
  return o.mode ? 'planned' : 'surprise'
}

/** "Recorde ao alcance": a meta da progressão passaria do recorde (FR-035). */
export const recordReach = (target: SetValue, best: number): boolean => isRecord(target, best)

const kg = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

/** O recorde mostrado como série embaixo dos números (FR-036). */
export const recordLabel = (s: SetValue): { weight: string; reps: string } => ({
  weight: `recorde: ${kg(s.w)} kg`,
  reps: `recorde: ${s.r} ${s.r === 1 ? 'rep' : 'reps'} com ${kg(s.w)} kg`,
})
