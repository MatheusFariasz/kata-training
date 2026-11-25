// Fichas (data-model.md › fichas.name 1–40, fichas.is_active: exatamente uma em uso).
// Trocar, copiar ou criar ficha é bloqueado com treino em andamento (data-model.md › sessions.status).
import { RuleError } from '../../core/errors'
import { copyFicha, localDate, validName } from '../../core/ficha'
import type { FichaPronta } from '../../core/fichaPronta'
import type { Ficha } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, saveRow } from './base'

export const FICHA_NAME_MAX = 40

export { RuleError }

export const BLOCKED_BY_WORKOUT = 'Finalize o treino atual antes de trocar de ficha.'

export async function hasWorkoutInProgress(db: KataDb): Promise<boolean> {
  return (await db.sessions.where('status').equals('in_progress').filter((s) => !s.deletedAt).count()) > 0
}

async function assertNoWorkout(db: KataDb) {
  if (await hasWorkoutInProgress(db)) throw new RuleError(BLOCKED_BY_WORKOUT)
}

/** A em uso primeiro; as guardadas da mais nova para a mais antiga. */
export async function listFichas(db: KataDb): Promise<Local<Ficha>[]> {
  const all = await db.fichas.filter((f) => !f.deletedAt).toArray()
  return all.sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.startedOn.localeCompare(a.startedOn) || b.createdAt.localeCompare(a.createdAt))
}

export async function activeFicha(db: KataDb): Promise<Local<Ficha> | undefined> {
  return db.fichas.filter((f) => f.isActive && !f.deletedAt).first()
}

function cleanName(name: string): string {
  const n = validName(name, FICHA_NAME_MAX)
  if (!n) throw new RuleError(`O nome precisa ter de 1 a ${FICHA_NAME_MAX} caracteres.`)
  return n
}

export async function renameFicha(db: KataDb, id: string, name: string): Promise<void> {
  const n = cleanName(name)
  const f = await db.fichas.get(id)
  if (!f || f.deletedAt) return
  await saveRow(db, 'fichas', { ...f, name: n })
}

/** Guarda a que está em uso (primeiro, para nunca haver duas) e põe outra em uso. */
async function deactivateCurrent(db: KataDb, exceptId?: string) {
  const cur = await db.fichas.filter((f) => f.isActive && !f.deletedAt && f.id !== exceptId).toArray()
  for (const f of cur) await saveRow(db, 'fichas', { ...f, isActive: false })
}

const TABLES = (db: KataDb) => [db.fichas, db.treinos, db.fichaExercises, db.sessions, db.outbox]

export async function activateFicha(db: KataDb, id: string): Promise<void> {
  await db.transaction('rw', TABLES(db), async () => {
    await assertNoWorkout(db)
    const f = await db.fichas.get(id)
    if (!f || f.deletedAt || f.isActive) return
    await deactivateCurrent(db, id)
    await saveRow(db, 'fichas', { ...f, isActive: true })
  })
}

/** "Copiar a atual": a cópia já fica em uso e a atual vai para as guardadas. */
export async function copyActiveFicha(db: KataDb, userId: string, name?: string): Promise<Ficha> {
  return db.transaction('rw', TABLES(db), async () => {
    await assertNoWorkout(db)
    const cur = await activeFicha(db)
    if (!cur) throw new RuleError('Nenhuma ficha em uso para copiar.')
    const treinos = await db.treinos.where('fichaId').equals(cur.id).toArray()
    const exercises = await db.fichaExercises.where('treinoId').anyOf(treinos.map((t) => t.id)).toArray()
    const out = copyFicha({ treinos, exercises }, {
      userId,
      name: cleanName(name ?? `${cur.name} 2`.slice(0, FICHA_NAME_MAX)),
      today: localDate(),
    })
    await deactivateCurrent(db)
    await saveRow(db, 'fichas', out.ficha)
    for (const t of out.treinos) await saveRow(db, 'treinos', t)
    for (const e of out.exercises) await saveRow(db, 'fichaExercises', e)
    return out.ficha
  })
}

/** Ficha nova em uso, com um treino A vazio (toda ficha tem de 1 a 6 treinos). */
export async function createFicha(db: KataDb, userId: string, name = 'Nova ficha', firstTreino = 'Novo treino'): Promise<Ficha> {
  return db.transaction('rw', TABLES(db), async () => {
    await assertNoWorkout(db)
    const ficha: Ficha = { ...newRow(userId), name: cleanName(name), startedOn: localDate(), isActive: true }
    await deactivateCurrent(db)
    await saveRow(db, 'fichas', ficha)
    await saveRow(db, 'treinos', { ...newRow(userId), fichaId: ficha.id, position: 0, name: firstTreino, color: 'anil' })
    return ficha
  })
}

/** "Ficha pronta" (FR-003): a ficha, os treinos e os exercícios de uma vez, já em uso. */
export async function createFichaPronta(db: KataDb, userId: string, pronta: FichaPronta): Promise<{ ficha: Ficha; treinoIds: string[] }> {
  return db.transaction('rw', TABLES(db), async () => {
    await assertNoWorkout(db)
    const ficha: Ficha = { ...newRow(userId), name: cleanName(pronta.name), startedOn: localDate(), isActive: true }
    await deactivateCurrent(db)
    await saveRow(db, 'fichas', ficha)
    const treinoIds: string[] = []
    for (const [position, t] of pronta.treinos.entries()) {
      const treino = { ...newRow(userId), fichaId: ficha.id, position, name: t.name, color: t.color }
      await saveRow(db, 'treinos', treino)
      treinoIds.push(treino.id)
      for (const [i, e] of t.exercises.entries())
        await saveRow(db, 'fichaExercises', {
          ...newRow(userId), treinoId: treino.id, exerciseRef: e.ref, name: e.name, position: i,
          sets: e.sets, repMin: e.repMin, repMax: e.repMax, loadStep: e.loadStep, note: null,
        })
    }
    return { ficha, treinoIds }
  })
}
