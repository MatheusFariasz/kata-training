// Exercícios criados pela pessoa (data-model.md › custom_exercises.name 1–60, muscles opcional).
import { normalize } from '../../core/library'
import type { CustomExercise, ExerciseRef } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, saveRow } from './base'
import { RuleError } from '../../core/errors'

export const CUSTOM_NAME_MAX = 60

export async function listCustom(db: KataDb): Promise<Local<CustomExercise>[]> {
  return db.customExercises.filter((c) => !c.deletedAt).toArray()
}

/** Cria o exercício próprio; se já existe um com o mesmo nome, reaproveita (o recorde fica junto). */
export async function createCustom(db: KataDb, userId: string, name: string): Promise<CustomExercise & { ref: ExerciseRef }> {
  const n = name.replace(/\s+/g, ' ').trim()
  if (!n || n.length > CUSTOM_NAME_MAX) throw new RuleError(`O nome precisa ter de 1 a ${CUSTOM_NAME_MAX} caracteres.`)
  return db.transaction('rw', db.customExercises, db.outbox, async () => {
    const same = (await listCustom(db)).find((c) => normalize(c.name) === normalize(n))
    const row: CustomExercise = same ?? { ...newRow(userId), name: n, muscles: [] }
    if (!same) await saveRow(db, 'customExercises', row)
    return { ...row, ref: `custom:${row.id}` as ExerciseRef }
  })
}
