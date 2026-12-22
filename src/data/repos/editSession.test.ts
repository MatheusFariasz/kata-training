import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { rankOf } from '../../core/belts'
import { trends } from '../../core/trends'
import type { Session, SetLog } from '../../core/types'
import { makeProfile, makeSession, makeSetLog, USER_A } from '../../test/factories'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { saveRow } from './base'
import { deleteSession, saveSessionEdit, type SessionEdit } from './editSession'
import { historyFor } from './sessions'

let db: KataDb
beforeEach(async () => {
  db = await openAccountDb(USER_A)
  await saveRow(db, 'profiles', makeProfile({ createdAt: '2026-10-01T12:00:00.000Z' }))
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

const day = (d: string, o: Partial<Session> = {}) =>
  makeSession({ localDate: d, startedAt: `${d}T18:00:00.000Z`, finishedAt: `${d}T19:00:00.000Z`, fichaSize: 1, planned: [{ id: 'sup', sets: 2 }], ...o })
const log = (s: Session, position: number, weightKg: number, reps: number, o: Partial<SetLog> = {}) =>
  makeSetLog({ sessionId: s.id, fichaExerciseId: 'sup', position, weightKg, reps, loggedAt: s.startedAt.replace(':00.000', `:0${position}.000`), ...o })

async function seed() {
  const s1 = day('2026-11-02')
  const s2 = day('2026-11-09')
  const s3 = day('2026-11-16')
  const l = {
    a0: log(s1, 0, 60, 8), a1: log(s1, 1, 60, 8),
    b0: log(s2, 0, 600, 8, { recordKind: 'surprise' }), b1: log(s2, 1, 60, 8),
    c0: log(s3, 0, 62.5, 8), c1: log(s3, 1, 62.5, 8),
  }
  for (const s of [s1, s2, s3]) await saveRow(db, 'sessions', s)
  for (const x of Object.values(l)) await saveRow(db, 'setLogs', x)
  await db.outbox.clear()
  return { s1, s2, s3, l }
}
const editOf = (s: Session, logs: SetLog[], o: Partial<SessionEdit> = {}): SessionEdit => ({
  date: s.localDate,
  answers: { effort: s.effort, energy: s.energy, pain: s.pain, note: s.note },
  sets: logs.map((l) => ({ id: l.id, fichaExerciseId: l.fichaExerciseId, w: l.weightKg, r: l.reps })),
  ...o,
})
const TODAY = '2026-11-20'
const state = async () => {
  const [sessions, logs] = [await db.sessions.toArray(), await db.setLogs.toArray()]
  const live = logs.filter((x) => !x.deletedAt)
  return {
    history: await historyFor(db, 'lib:supino-reto'),
    trends: trends(sessions, logs),
    rank: rankOf(sessions, TODAY),
    records: live.filter((x) => x.recordKind !== 'none').map((x) => [x.weightKg, x.reps, x.position]),
  }
}

describe('saveSessionEdit', () => {
  it('600 → 60: recorde, última vez, Progresso e faixa iguais aos de quem registrou certo (SC-005)', async () => {
    const { s2, l } = await seed()
    const e = editOf(s2, [l.b0, l.b1])
    e.sets[0].w = 60
    await saveSessionEdit(db, s2.id, e, TODAY)
    const fixed = await state()
    expect(fixed.history).toMatchObject({ bestSet: { w: 62.5, r: 8 } })
    expect(fixed.records).toEqual([[62.5, 8, 0]])
    const clone = await db.outbox.toArray()
    await db.sessions.clear()
    await db.setLogs.clear()
    const right = await seed()
    await saveRow(db, 'setLogs', { ...right.l.b0, weightKg: 60, recordKind: 'none' })
    await saveRow(db, 'setLogs', { ...right.l.c0, recordKind: 'surprise' })
    expect(await state()).toEqual(fixed)
    // só o que mudou vai para a nuvem: a série corrigida e a que virou recorde
    expect(clone.map((o) => o.rowId).sort()).toEqual([l.b0.id, l.c0.id].sort())
  })

  it('adiciona, remove, responde e muda o dia, tudo junto', async () => {
    const { s3, l } = await seed()
    await saveSessionEdit(
      db,
      s3.id,
      editOf(s3, [l.c0], {
        date: '2026-11-15',
        answers: { effort: 4, energy: 'normal', pain: [], note: '  boa ' },
        sets: [{ id: l.c0.id, fichaExerciseId: 'sup', w: 62.5, r: 8 }, { id: null, fichaExerciseId: 'sup', w: 65, r: 6 }, { id: null, fichaExerciseId: 'sup', w: 65, r: 5 }],
      }),
      TODAY,
    )
    expect(await db.sessions.get(s3.id)).toMatchObject({ localDate: '2026-11-15', finishedAt: '2026-11-15T19:00:00.000Z', effort: 4, note: 'boa', complete: true })
    const live = (await db.setLogs.where('sessionId').equals(s3.id).toArray()).filter((x) => !x.deletedAt).sort((a, b) => a.position - b.position)
    expect(live.map((x) => [x.weightKg, x.reps])).toEqual([[62.5, 8], [65, 6], [65, 5]])
    expect(live.every((x) => x.exerciseName === 'Supino reto' && x.loggedAt.startsWith('2026-11-15'))).toBe(true)
    expect((await db.setLogs.get(l.c1.id))?.deletedAt).toBeTruthy()
  })

  it('tirar série deixa o treino incompleto; só mudar a nota não mexe nisso', async () => {
    const { s1, l } = await seed()
    await saveSessionEdit(db, s1.id, editOf(s1, [l.a0]), TODAY)
    expect((await db.sessions.get(s1.id))?.complete).toBe(false)
  })

  it('exercício sem série de trabalho perde também o aquecimento', async () => {
    const { s1, l } = await seed()
    const other = log(s1, 0, 20, 12, { fichaExerciseId: 'tri', exerciseRef: 'lib:triceps-corda' })
    const warm = log(s1, 9, 30, 10, { isWarmup: true })
    await saveRow(db, 'setLogs', other)
    await saveRow(db, 'setLogs', warm)
    await saveSessionEdit(db, s1.id, editOf(s1, [other]), TODAY)
    for (const id of [l.a0.id, l.a1.id, warm.id]) expect((await db.setLogs.get(id))?.deletedAt).toBeTruthy()
  })

  it('recusa treino vazio, dia no futuro ou antes da conta, e treino em andamento; nada é gravado', async () => {
    const { s2, l } = await seed()
    const ok = editOf(s2, [l.b0])
    await expect(saveSessionEdit(db, s2.id, { ...ok, sets: [] }, TODAY)).rejects.toThrow('ao menos uma série')
    await expect(saveSessionEdit(db, s2.id, { ...ok, date: '2026-11-21' }, TODAY)).rejects.toThrow('futuro')
    await expect(saveSessionEdit(db, s2.id, { ...ok, date: '2026-09-30' }, TODAY)).rejects.toThrow('criação da conta')
    await expect(saveSessionEdit(db, s2.id, { ...ok, sets: [{ ...ok.sets[0], w: -1 }] }, TODAY)).rejects.toThrow('negativa')
    const live = day('2026-11-20', { status: 'in_progress', finishedAt: null })
    await saveRow(db, 'sessions', live)
    await db.outbox.clear()
    await expect(saveSessionEdit(db, live.id, ok, TODAY)).rejects.toThrow()
    await expect(deleteSession(db, live.id)).rejects.toThrow()
    expect(await db.outbox.count()).toBe(0)
  })
})

describe('deleteSession', () => {
  it('apaga treino e séries, refaz os recordes e funciona pela fila (sem internet)', async () => {
    const { s2, l } = await seed()
    await deleteSession(db, s2.id)
    expect((await db.sessions.get(s2.id))?.deletedAt).toBeTruthy()
    expect((await db.setLogs.get(l.b0.id))?.deletedAt).toBeTruthy()
    expect((await db.setLogs.get(l.c0.id))?.recordKind).toBe('surprise')
    expect((await state()).history.bestSet).toEqual({ w: 62.5, r: 8 })
    expect((await db.outbox.toArray()).map((o) => o.rowId)).toEqual(expect.arrayContaining([s2.id, l.b0.id, l.b1.id, l.c0.id]))
  })
})
