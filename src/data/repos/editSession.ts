// Corrigir e apagar um treino salvo (Feature 2, FR-025 a FR-033). Tudo numa transação: ou grava inteiro
// ou não grava nada. Só as linhas que mudaram vão para a fila de envio.
import Dexie from 'dexie'
import { completeAfterEdit, markChanges, moveSession } from '../../core/editSession'
import { RuleError } from '../../core/errors'
import { localDate } from '../../core/ficha'
import type { Session, SetLog } from '../../core/types'
import type { KataDb } from '../db'
import { newRow, removeRow, saveRow } from './base'
import { checkAnswers, type Answers } from './sessions'
import { cleanSet, sessionLogs } from './setLogs'

export interface EditedSet {
  /** null = série nova. */
  id: string | null
  fichaExerciseId: string
  w: number
  r: number
}

export interface SessionEdit {
  /** AAAA-MM-DD */
  date: string
  answers: Answers
  /** Todas as séries de trabalho que ficam, em ordem. */
  sets: EditedSet[]
}

const TABLES = (db: KataDb) => [db.sessions, db.setLogs, db.treinos, db.fichaExercises, db.profiles, db.outbox]

async function savedSession(db: KataDb, id: string): Promise<Session> {
  const s = await db.sessions.get(id)
  if (!s || s.deletedAt || s.status !== 'done') throw new RuleError('Este treino não está mais no histórico.')
  return s
}

/** Refaz as marcas de recorde dos exercícios mudados. */
async function rebuildMarks(db: KataDb, refs: Iterable<string>) {
  const sessions = await db.sessions.toArray()
  for (const ref of refs) {
    const logs = await db.setLogs.where('[exerciseRef+loggedAt]').between([ref, Dexie.minKey], [ref, Dexie.maxKey]).toArray()
    for (const c of markChanges(sessions, logs)) await saveRow(db, 'setLogs', { ...logs.find((l) => l.id === c.id)!, recordKind: c.recordKind })
  }
}

/** Primeiro dia que um treino pode ter: o da criação da conta (ou o dia que ele já tem). */
export async function firstDay(db: KataDb): Promise<string | null> {
  const p = await db.profiles.get(db.userId)
  return p ? localDate(new Date(p.createdAt)) : null
}

/** O que a ficha prevê hoje; null se o treino não existe mais. */
async function currentPlan(db: KataDb, treinoId: string) {
  const t = await db.treinos.get(treinoId)
  if (!t || t.deletedAt) return null
  const exs = await db.fichaExercises.where('treinoId').equals(treinoId).filter((e) => !e.deletedAt).toArray()
  return exs.length ? exs.map((e) => ({ id: e.id, sets: e.sets })) : null
}

export async function saveSessionEdit(db: KataDb, id: string, edit: SessionEdit, today = localDate()): Promise<void> {
  if (!edit.sets.length) throw new RuleError('O treino precisa de ao menos uma série.')
  const answers = checkAnswers(edit.answers)
  const wanted = edit.sets.map((s) => ({ ...s, ...cleanSet(s) }))
  await db.transaction('rw', TABLES(db), async () => {
    const original = await savedSession(db, id)
    if (edit.date !== original.localDate) {
      if (edit.date > today) throw new RuleError('O dia do treino não pode ser no futuro.')
      const first = await firstDay(db)
      if (first && edit.date < first) throw new RuleError('O dia do treino não pode ser antes da criação da conta.')
    }
    const before = await sessionLogs(db, id)
    const moved = edit.date === original.localDate ? { session: original, logs: before } : moveSession(original, before, edit.date)
    const touched = new Set<string>()
    if (moved.session !== original) before.forEach((l) => touched.add(l.exerciseRef))

    const keep = new Map(wanted.filter((s) => s.id).map((s) => [s.id, s]))
    const alive = new Set(wanted.map((s) => s.fichaExerciseId))
    for (const [i, l] of moved.logs.entries()) {
      const s = keep.get(l.id)
      const gone = l.isWarmup ? !alive.has(l.fichaExerciseId) : !s
      const changed = !!s && (s.w !== l.weightKg || s.r !== l.reps)
      if (gone) await removeRow(db, 'setLogs', l.id)
      else if (changed || l !== before[i]) await saveRow(db, 'setLogs', { ...l, ...(s ? { weightKg: s.w, reps: s.r } : {}) })
      if (gone || changed) touched.add(l.exerciseRef)
    }
    const added = wanted.filter((s) => !s.id)
    const next = new Map<string, SetLog>()
    for (const s of added) {
      const mine = moved.logs.filter((l) => l.fichaExerciseId === s.fichaExerciseId)
      const last = next.get(s.fichaExerciseId) ?? mine[mine.length - 1]
      if (!last) throw new RuleError('Só dá para adicionar série a um exercício feito neste treino.')
      const row: SetLog = {
        ...newRow(db.userId),
        sessionId: id,
        fichaExerciseId: last.fichaExerciseId,
        exerciseRef: last.exerciseRef,
        exerciseName: last.exerciseName,
        position: last.position + 1,
        weightKg: s.w,
        reps: s.r,
        isWarmup: false,
        recordKind: 'none',
        loggedAt: new Date(Date.parse(last.loggedAt) + 1000).toISOString(),
      }
      await saveRow(db, 'setLogs', row)
      next.set(s.fichaExerciseId, row)
      touched.add(row.exerciseRef)
    }

    const count = (list: { fichaExerciseId: string }[]) =>
      list.reduce<Record<string, number>>((n, x) => ({ ...n, [x.fichaExerciseId]: (n[x.fichaExerciseId] ?? 0) + 1 }), {})
    const was = count(before.filter((l) => !l.isWarmup))
    const now = count(wanted)
    const sameCount = [...new Set([...Object.keys(was), ...Object.keys(now)])].every((k) => was[k] === now[k])
    const session: Session = {
      ...moved.session,
      ...answers,
      complete: sameCount ? original.complete : completeAfterEdit(original, now, await currentPlan(db, original.treinoId)),
    }
    if (JSON.stringify(session) !== JSON.stringify(original)) await saveRow(db, 'sessions', session)
    await rebuildMarks(db, touched)
  })
}

export async function deleteSession(db: KataDb, id: string): Promise<void> {
  await db.transaction('rw', TABLES(db), async () => {
    await savedSession(db, id)
    const logs = await sessionLogs(db, id)
    for (const l of logs) await removeRow(db, 'setLogs', l.id)
    await removeRow(db, 'sessions', id)
    await rebuildMarks(db, new Set(logs.map((l) => l.exerciseRef)))
  })
}
