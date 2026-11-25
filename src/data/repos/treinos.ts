// Treinos (data-model.md › treinos.position 0–5, treinos.name 1–40, treinos.color).
import { canDeleteTreino, nextTreino, positionsAfterDelete, validName } from '../../core/ficha'
import type { Treino, TreinoColor } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, removeRow, saveRow } from './base'
import { RuleError } from '../../core/errors'

export const TREINO_NAME_MAX = 40

export async function listTreinos(db: KataDb, fichaId: string): Promise<Local<Treino>[]> {
  const all = await db.treinos.where('fichaId').equals(fichaId).filter((t) => !t.deletedAt).toArray()
  return all.sort((a, b) => a.position - b.position)
}

/** "+ Novo treino": próxima letra e a primeira cor não usada. */
export async function addTreino(db: KataDb, userId: string, fichaId: string): Promise<Treino> {
  return db.transaction('rw', db.treinos, db.outbox, async () => {
    const next = nextTreino(await listTreinos(db, fichaId))
    if (!next) throw new RuleError('A ficha já tem 6 treinos.')
    const t: Treino = { ...newRow(userId), fichaId, position: next.position, name: 'Novo treino', color: next.color }
    await saveRow(db, 'treinos', t)
    return t
  })
}

export async function updateTreino(db: KataDb, id: string, patch: { name?: string; color?: TreinoColor }): Promise<void> {
  const t = await db.treinos.get(id)
  if (!t || t.deletedAt) return
  let name = t.name
  if (patch.name !== undefined) {
    const n = validName(patch.name, TREINO_NAME_MAX)
    if (!n) throw new RuleError(`O nome precisa ter de 1 a ${TREINO_NAME_MAX} caracteres.`)
    name = n
  }
  await saveRow(db, 'treinos', { ...t, name, color: patch.color ?? t.color })
}

/** Exclui o treino e os exercícios dele; os seguintes sobem de letra. O histórico fica (sessions guardam a cópia). */
export async function deleteTreino(db: KataDb, id: string): Promise<void> {
  await db.transaction('rw', db.treinos, db.fichaExercises, db.outbox, async () => {
    const t = await db.treinos.get(id)
    if (!t || t.deletedAt) return
    const siblings = await listTreinos(db, t.fichaId)
    if (!canDeleteTreino(siblings)) throw new RuleError('A ficha precisa de ao menos um treino.')
    await removeRow(db, 'treinos', id)
    for (const e of await db.fichaExercises.where('treinoId').equals(id).toArray()) await removeRow(db, 'fichaExercises', e.id)
    for (const m of positionsAfterDelete(siblings, id)) {
      const s = siblings.find((x) => x.id === m.id)!
      await saveRow(db, 'treinos', { ...s, position: m.position })
    }
  })
}
