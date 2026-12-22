// Treinos feitos ou em andamento (data-model.md › sessions.status, sessions.local_date, sessions.ficha_size).
// Só existe um em andamento por conta; ele sobrevive a fechar o app (FR-020).
import Dexie from 'dexie'
import { RuleError } from '../../core/errors'
import { localDate } from '../../core/ficha'
import { lastTime } from '../../core/lastTime'
import { bestSet, e1rm } from '../../core/records'
import { isSessionComplete } from '../../core/summary'
import { letterOf, type Energy, type PainSpot, type Session, type SetValue } from '../../core/types'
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
      planned: null,
    }
    await saveRow(db, 'sessions', s)
    return s
  })
}

export interface ExerciseHistory {
  /** "Última vez" (séries de trabalho). */
  last: SetValue[]
  /** Recorde (maior 1RM de Epley) dos treinos concluídos; 0 = sem recorde. */
  best: number
  /** A série do recorde, para mostrar "recorde: 60 kg". */
  bestSet: SetValue | null
}

/** Última vez e recorde de um exercício, lidos do banco (índice [exerciseRef+loggedAt]). */
export async function historyFor(db: KataDb, exerciseRef: string): Promise<ExerciseHistory> {
  const logs = await db.setLogs.where('[exerciseRef+loggedAt]').between([exerciseRef, Dexie.minKey], [exerciseRef, Dexie.maxKey]).toArray()
  if (!logs.length) return { last: [], best: 0, bestSet: null }
  const sessions = await db.sessions.where('id').anyOf([...new Set(logs.map((l) => l.sessionId))]).toArray()
  const done = new Set(sessions.filter((s) => s.status === 'done' && !s.deletedAt).map((s) => s.id))
  const work = logs.filter((l) => !l.deletedAt && !l.isWarmup && done.has(l.sessionId)).map((l) => ({ w: l.weightKg, r: l.reps }))
  const top = bestSet(work)
  return { last: lastTime(logs, sessions, exerciseRef), best: top ? e1rm(top.w, top.r) : 0, bestSet: top }
}

/** "Última vez" de um exercício. */
export const lastTimeFor = async (db: KataDb, exerciseRef: string): Promise<SetValue[]> => (await historyFor(db, exerciseRef)).last

/** Volume do último treino concluído do mesmo treino (null se não houver). */
export async function previousVolume(db: KataDb, session: Session): Promise<number | null> {
  const prev = (await db.sessions.where('treinoId').equals(session.treinoId).filter((s) => s.status === 'done' && !s.deletedAt && s.id !== session.id).toArray())
    .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt))[0]
  if (!prev) return null
  const logs = await db.setLogs.where('sessionId').equals(prev.id).filter((l) => !l.deletedAt && !l.isWarmup).toArray()
  return logs.reduce((t, l) => t + l.weightKg * l.reps, 0)
}

export interface Answers {
  effort: number | null
  energy: Energy | null
  /** [] = "Nenhuma"; null = pulou. */
  pain: PainSpot[] | null
  note: string | null
}

export const NOTE_MAX = 500

/** Confere as respostas do questionário e limpa a nota. */
export function checkAnswers({ effort, energy, pain, note: raw }: Answers): Answers {
  const note = raw?.trim() || null
  if (note && note.length > NOTE_MAX) throw new RuleError(`A nota pode ter até ${NOTE_MAX} caracteres.`)
  if (effort !== null && !(Number.isInteger(effort) && effort >= 1 && effort <= 5)) throw new RuleError('Esforço vai de 1 a 5.')
  return { effort, energy, pain, note }
}

/**
 * Salvar (FR-041): o treino vira `done` com hora de término, respostas e `complete`
 * (data-model.md › sessions.complete, sessions.counts_in_queue fica como começou).
 */
export async function finishSession(db: KataDb, sessionId: string, answers: Answers): Promise<Session> {
  const clean = checkAnswers(answers)
  return db.transaction('rw', db.sessions, db.setLogs, db.fichaExercises, db.outbox, async () => {
    const s = await db.sessions.get(sessionId)
    if (!s || s.deletedAt || s.status !== 'in_progress') throw new RuleError('Este treino já foi concluído.')
    const logs = await db.setLogs.where('sessionId').equals(sessionId).filter((l) => !l.deletedAt && !l.isWarmup).toArray()
    if (!logs.length) throw new RuleError('Registre ao menos uma série para finalizar')
    const exs = await db.fichaExercises.where('treinoId').equals(s.treinoId).filter((e) => !e.deletedAt).toArray()
    const complete = isSessionComplete(exs.map((e) => ({ planned: e.sets, done: logs.filter((l) => l.fichaExerciseId === e.id).length })))
    const done: Session = {
      ...s,
      status: 'done',
      finishedAt: new Date().toISOString(),
      complete,
      planned: exs.map((e) => ({ id: e.id, sets: e.sets })),
      ...clean,
    }
    await saveRow(db, 'sessions', done)
    return done
  })
}
