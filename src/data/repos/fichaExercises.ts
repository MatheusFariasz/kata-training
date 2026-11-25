// Exercícios da ficha (data-model.md › ficha_exercises.sets 1–10, rep_min/rep_max 1–50 com mín ≤ máx,
// load_step 1|2|2,5|5|10, note até 120, name, exercise_ref `lib:`|`custom:`, que não muda ao renomear).
import { clampExercise, validName } from '../../core/ficha'
import { LOAD_STEPS, type ExerciseRef, type FichaExercise, type LoadStep } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, removeRow, saveRow } from './base'
import { RuleError } from '../../core/errors'

export const EXERCISE_NAME_MAX = 60
export const NOTE_MAX = 120
const REF = /^(lib:[a-z0-9-]+|custom:[0-9a-f-]{36})$/

export async function listExercises(db: KataDb, treinoId: string): Promise<Local<FichaExercise>[]> {
  const all = await db.fichaExercises.where('treinoId').equals(treinoId).filter((e) => !e.deletedAt).toArray()
  return all.sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt))
}

/** Entra no fim do treino com 3 × 8–12 e passo de 2,5 kg, como no protótipo. */
export async function addExercise(db: KataDb, userId: string, treinoId: string, ex: { ref: ExerciseRef; name: string }): Promise<FichaExercise> {
  if (!REF.test(ex.ref)) throw new RuleError('Exercício inválido.')
  const name = validName(ex.name, EXERCISE_NAME_MAX)
  if (!name) throw new RuleError(`O nome precisa ter de 1 a ${EXERCISE_NAME_MAX} caracteres.`)
  return db.transaction('rw', db.fichaExercises, db.outbox, async () => {
    const cur = await listExercises(db, treinoId)
    const position = cur.length ? Math.max(...cur.map((e) => e.position)) + 1 : 0
    const row: FichaExercise = {
      ...newRow(userId), treinoId, exerciseRef: ex.ref, name, position,
      sets: 3, repMin: 8, repMax: 12, loadStep: 2.5, note: null,
    }
    await saveRow(db, 'fichaExercises', row)
    return row
  })
}

export interface ExercisePatch {
  name?: string
  sets?: number
  repMin?: number
  repMax?: number
  loadStep?: LoadStep
  note?: string | null
}

export async function updateExercise(db: KataDb, id: string, patch: ExercisePatch): Promise<void> {
  const e = await db.fichaExercises.get(id)
  if (!e || e.deletedAt) return
  let name = e.name
  if (patch.name !== undefined) {
    const n = validName(patch.name, EXERCISE_NAME_MAX)
    if (!n) throw new RuleError(`O nome precisa ter de 1 a ${EXERCISE_NAME_MAX} caracteres.`)
    name = n
  }
  const rule = clampExercise({ sets: patch.sets ?? e.sets, repMin: patch.repMin ?? e.repMin, repMax: patch.repMax ?? e.repMax })
  const loadStep = patch.loadStep ?? e.loadStep
  if (!LOAD_STEPS.includes(loadStep)) throw new RuleError('Passo de carga inválido.')
  let note = e.note
  if (patch.note !== undefined) {
    note = patch.note?.trim() || null
    if (note && note.length > NOTE_MAX) throw new RuleError(`A observação pode ter até ${NOTE_MAX} caracteres.`)
  }
  await saveRow(db, 'fichaExercises', { ...e, ...rule, name, loadStep, note })
}

export const removeExercise = (db: KataDb, id: string): Promise<void> => removeRow(db, 'fichaExercises', id)
