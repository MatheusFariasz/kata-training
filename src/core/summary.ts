// Resumo do treino (FR-039): volume, variação contra o último treino da mesma letra,
// recordes do dia e variação de cada exercício (ou "pulado").
import type { RecordKind, SetValue } from './types'

/** Σ carga × reps das séries de trabalho (peso do corpo conta 0). */
export const volume = (sets: readonly SetValue[]): number => sets.reduce((t, s) => t + s.w * s.r, 0)

const reps = (sets: readonly SetValue[]) => sets.reduce((t, s) => t + s.r, 0)
const pct = (now: number, before: number) => ((now - before) / before) * 100

export interface SummaryInput {
  /** Volume do último treino concluído do mesmo treino; null se não houver. */
  previousVolume: number | null
  exercises: { name: string; sets: (SetValue & { recordKind: RecordKind })[]; last: SetValue[] }[]
}

export interface SummaryRow {
  name: string
  /** Variação contra a última vez; null sem última vez. Sem carga, compara reps. */
  changePct: number | null
  skipped: boolean
}

export interface Summary {
  volume: number
  volumeChangePct: number | null
  records: number
  surprises: number
  rows: SummaryRow[]
}

export function summarize({ previousVolume, exercises }: SummaryInput): Summary {
  const all = exercises.flatMap((e) => e.sets)
  const total = volume(all)
  const rows = exercises.map<SummaryRow>((e) => {
    if (!e.sets.length) return { name: e.name, changePct: null, skipped: true }
    const before = volume(e.last) || reps(e.last)
    const now = volume(e.sets) || reps(e.sets)
    return { name: e.name, changePct: before ? pct(now, before) : null, skipped: false }
  })
  return {
    volume: total,
    volumeChangePct: previousVolume ? pct(total, previousVolume) : null,
    records: all.filter((s) => s.recordKind !== 'none').length,
    surprises: all.filter((s) => s.recordKind === 'surprise').length,
    rows,
  }
}

/** data-model.md › sessions.complete: todas as séries planejadas de todos os exercícios feitas. */
export const isSessionComplete = (exs: readonly { planned: number; done: number }[]): boolean =>
  exs.length > 0 && exs.every((e) => e.done >= e.planned)

/** "+12,5%" / "−3%" */
export function fmtPct(p: number): string {
  // arredonda pelo valor absoluto: −43,75 vira −43,8 (Math.round levaria a −43,7)
  const abs = Math.round(Math.abs(p) * 10) / 10
  return `${p < 0 && abs > 0 ? '−' : '+'}${String(abs).replace('.', ',')}%`
}
