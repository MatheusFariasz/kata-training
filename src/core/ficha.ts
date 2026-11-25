// Regras da ficha (data-model.md › fichas, treinos, ficha_exercises). Funções puras.
import { letterOf, MAX_TREINOS, TREINO_COLORS, type Ficha, type FichaExercise, type LoadStep, type Treino, type TreinoColor } from './types'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** data-model.md › treinos.color: a primeira cor ainda não usada na ficha. */
export function firstUnusedColor(used: readonly TreinoColor[]): TreinoColor {
  return TREINO_COLORS.find((c) => !used.includes(c)) ?? TREINO_COLORS[0]
}

/** Posição, letra e cor do próximo treino; null com 6 treinos (data-model.md › treinos.position). */
export function nextTreino(treinos: readonly Treino[]): { position: number; letter: string; color: TreinoColor } | null {
  const live = treinos.filter((t) => !t.deletedAt)
  if (live.length >= MAX_TREINOS) return null
  const position = live.length
  return { position, letter: letterOf(position), color: firstUnusedColor(live.map((t) => t.color)) }
}

/** Ao excluir um treino, os seguintes sobem uma posição. Devolve só os que mudam. */
export function positionsAfterDelete(treinos: readonly Treino[], removedId: string): { id: string; position: number }[] {
  return treinos
    .filter((t) => !t.deletedAt && t.id !== removedId)
    .sort((a, b) => a.position - b.position)
    .map((t, position) => ({ id: t.id, position, was: t.position }))
    .filter((t) => t.position !== t.was)
    .map(({ id, position }) => ({ id, position }))
}

/** A ficha precisa de ao menos um treino. */
export const canDeleteTreino = (treinos: readonly Treino[]): boolean => treinos.filter((t) => !t.deletedAt).length > 1

export interface CopyOptions {
  userId: string
  name: string
  /** AAAA-MM-DD */
  today: string
  newId?: () => string
  now?: string
}

/**
 * "Copiar a atual": ficha nova (já em uso) com treinos e exercícios de ids novos.
 * O exercise_ref é o mesmo, então recorde e "última vez" continuam (FR-018a).
 */
export function copyFicha(
  src: { treinos: readonly Treino[]; exercises: readonly FichaExercise[] },
  { userId, name, today, newId = () => crypto.randomUUID(), now = new Date().toISOString() }: CopyOptions,
): { ficha: Ficha; treinos: Treino[]; exercises: FichaExercise[] } {
  const base = () => ({ id: newId(), userId, createdAt: now, updatedAt: now, deletedAt: null })
  const ficha: Ficha = { ...base(), name, startedOn: today, isActive: true }
  const treinos: Treino[] = []
  const exercises: FichaExercise[] = []
  for (const t of [...src.treinos].filter((x) => !x.deletedAt).sort((a, b) => a.position - b.position)) {
    const nt: Treino = { ...base(), fichaId: ficha.id, position: t.position, name: t.name, color: t.color }
    treinos.push(nt)
    for (const e of src.exercises.filter((x) => x.treinoId === t.id && !x.deletedAt).sort((a, b) => a.position - b.position)) {
      exercises.push({
        ...base(),
        treinoId: nt.id,
        exerciseRef: e.exerciseRef,
        name: e.name,
        position: e.position,
        sets: e.sets,
        repMin: e.repMin,
        repMax: e.repMax,
        loadStep: e.loadStep,
        note: e.note,
      })
    }
  }
  return { ficha, treinos, exercises }
}

export const fmtKg = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

/** A regra do exercício em uma frase (FR-016). */
export function ruleSentence(e: { sets: number; repMin: number; repMax: number; loadStep: LoadStep | number }): string {
  return `Faça ${e.sets} séries de ${e.repMin} a ${e.repMax} reps. Chegou em ${e.repMax}? Na próxima vez a carga sobe ${fmtKg(e.loadStep)} kg e você volta para ${e.repMin}.`
}

type Rule = { sets: number; repMin: number; repMax: number }
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/**
 * data-model.md › ficha_exercises.sets (1–10), rep_min/rep_max (1–50, mín ≤ máx).
 * `moved` diz qual campo a pessoa mexeu: o outro se ajusta para manter mín ≤ máx.
 */
export function clampExercise(r: Rule, moved: 'repMin' | 'repMax' = 'repMin'): Rule {
  const sets = clamp(r.sets, 1, 10)
  let repMin = clamp(r.repMin, 1, 50)
  let repMax = clamp(r.repMax, 1, 50)
  if (repMin > repMax) {
    if (moved === 'repMin') repMax = repMin
    else repMin = repMax
  }
  return { sets, repMin, repMax }
}

/** "nov 2026" a partir de AAAA-MM-DD. */
export function formatSince(date: string): string {
  const [y, m] = date.split('-')
  return `${MESES[Number(m) - 1]} ${y}`
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "desde nov 2026 · 3 treinos" */
export const fichaSince = (startedOn: string, treinos: number): string =>
  `desde ${formatSince(startedOn)} · ${plural(treinos, 'treino', 'treinos')}`

/** "desde nov 2026 · 3 treinos · 1 guardada" */
export const fichaLine = (startedOn: string, treinos: number, guardadas: number): string =>
  `${fichaSince(startedOn, treinos)} · ${plural(guardadas, 'guardada', 'guardadas')}`

/** Nome aparado com 1 a `max` caracteres, ou null se não vale. */
export function validName(s: string, max: number): string | null {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length >= 1 && t.length <= max ? t : null
}

/** Data local AAAA-MM-DD. */
export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
