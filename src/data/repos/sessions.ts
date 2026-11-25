// Treinos feitos ou em andamento (data-model.md › sessions.status, sessions.local_date, sessions.ficha_size).
// Só existe um em andamento por conta; ele sobrevive a fechar o app (FR-020).
import { RuleError } from '../../core/errors'
import { localDate } from '../../core/ficha'
import { lastTime } from '../../core/lastTime'
import { letterOf, type Session, type SetValue } from '../../core/types'
import type { KataDb, Local } from '../db'
import { newRow, saveRow } from './base'

export async function currentSession(db: KataDb): Promise<Local<Session> | undefined> {
  return db.sessions.where('status').equals('in_progress').filter((s) => !s.deletedAt).first()
}

/**
 * Começa o treino guardando como o treino estava no dia (letra, nome, cor, tamanho da ficha).
 * Se já há um em andamento, devolve ele (retomar).
 */
export async function startSession(db: KataDb, treinoId: string, opts: { countsInQueue?: boolean } = {}): Promise<Session> {
  return db.transaction('rw', db.sessions, db.treinos, db.fichaExercises, db.outbox, async () => {
    const open = await currentSession(db)
    if (open) return open
    const treino = await db.treinos.get(treinoId)
    if (!treino || treino.deletedAt) throw new RuleError('Este treino não existe mais.')
    const exercises = await db.fichaExercises.where('treinoId').equals(treinoId).filter((e) => !e.deletedAt).count()
    if (!exercises) throw new RuleError('Este treino ainda não tem exercícios.')
    const fichaSize = await db.treinos.where('fichaId').equals(treino.fichaId).filter((t) => !t.deletedAt).count()
    const now = new Date()
    const s: Session = {
      ...newRow(db.userId),
      fichaId: treino.fichaId,
      treinoId,
      letter: letterOf(treino.position),
      treinoName: treino.name,
      color: treino.color,
      fichaSize,
      status: 'in_progress',
      startedAt: now.toISOString(),
      finishedAt: null,
      localDate: localDate(now),
      complete: false,
      countsInQueue: opts.countsInQueue ?? true,
      effort: null,
      energy: null,
      pain: null,
      note: null,
    }
    await saveRow(db, 'sessions', s)
    return s
  })
}

/** "Última vez" de um exercício, lida do banco (índice [exerciseRef+loggedAt]). */
export async function lastTimeFor(db: KataDb, exerciseRef: string): Promise<SetValue[]> {
  const logs = await db.setLogs.where('[exerciseRef+loggedAt]').between([exerciseRef, ''], [exerciseRef, '￿']).toArray()
  if (!logs.length) return []
  const sessions = await db.sessions.where('id').anyOf([...new Set(logs.map((l) => l.sessionId))]).toArray()
  return lastTime(logs, sessions, exerciseRef)
}
