// Séries registradas (data-model.md › set_logs.weight_kg ≥ 0, set_logs.reps ≥ 1, set_logs.is_warmup).
// Corrigir, remover e desfazer só com o treino em andamento (data-model.md › set_logs, regra de edição).
import { RuleError } from '../../core/errors'
import type { FichaExercise, RecordKind, SetLog, SetValue } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, removeRow, saveRow } from './base'

const LOCKED = 'Esta série é de um treino já concluído.'

export function cleanSet(v: SetValue): SetValue {
  if (!Number.isFinite(v.w) || v.w < 0) throw new RuleError('A carga não pode ser negativa.')
  if (!Number.isInteger(v.r) || v.r < 1) throw new RuleError('Informe ao menos 1 repetição.')
  return { w: Math.round(v.w * 100) / 100, r: v.r }
}

async function assertOpen(db: KataDb, sessionId: string) {
  const s = await db.sessions.get(sessionId)
  if (!s || s.deletedAt || s.status !== 'in_progress') throw new RuleError(LOCKED)
}

export async function sessionLogs(db: KataDb, sessionId: string): Promise<Local<SetLog>[]> {
  const all = await db.setLogs.where('sessionId').equals(sessionId).filter((l) => !l.deletedAt).toArray()
  return all.sort((a, b) => a.position - b.position || a.loggedAt.localeCompare(b.loggedAt))
}

/** Registra uma série (ou aquecimento) com um toque. */
export async function logSet(
  db: KataDb,
  sessionId: string,
  ex: Pick<FichaExercise, 'id' | 'exerciseRef' | 'name'>,
  value: SetValue & { warmup?: boolean; recordKind?: RecordKind },
): Promise<SetLog> {
  const v = cleanSet(value)
  return db.transaction('rw', db.sessions, db.setLogs, db.outbox, async () => {
    await assertOpen(db, sessionId)
    const mine = (await sessionLogs(db, sessionId)).filter((l) => l.fichaExerciseId === ex.id)
    const position = mine.length ? Math.max(...mine.map((l) => l.position)) + 1 : 0
    const row: SetLog = {
      ...newRow(db.userId),
      sessionId,
      fichaExerciseId: ex.id,
      exerciseRef: ex.exerciseRef,
      exerciseName: ex.name,
      position,
      weightKg: v.w,
      reps: v.r,
      isWarmup: value.warmup ?? false,
      recordKind: value.warmup ? 'none' : (value.recordKind ?? 'none'),
      loggedAt: new Date().toISOString(),
    }
    await saveRow(db, 'setLogs', row)
    return row
  })
}

/** "Corrigir série N": muda carga e reps. */
export async function correctSet(db: KataDb, id: string, value: SetValue): Promise<void> {
  const v = cleanSet(value)
  await db.transaction('rw', db.sessions, db.setLogs, db.outbox, async () => {
    const l = await db.setLogs.get(id)
    if (!l || l.deletedAt) return
    await assertOpen(db, l.sessionId)
    await saveRow(db, 'setLogs', { ...l, weightKg: v.w, reps: v.r })
  })
}

/** Remover ou desfazer uma série. */
export async function removeSet(db: KataDb, id: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.setLogs, db.outbox, async () => {
    const l = await db.setLogs.get(id)
    if (!l || l.deletedAt) return
    await assertOpen(db, l.sessionId)
    await removeRow(db, 'setLogs', id)
  })
}
