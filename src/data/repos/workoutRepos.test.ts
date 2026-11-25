import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { USER_A } from '../../test/factories'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { addExercise } from './fichaExercises'
import { createFicha } from './fichas'
import { currentSession, finishSession, lastTimeFor, previousVolume, startSession } from './sessions'
import { correctSet, logSet, removeSet, sessionLogs } from './setLogs'
import { addTreino, listTreinos, updateTreino } from './treinos'

let db: KataDb
beforeEach(async () => {
  db = await openAccountDb(USER_A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

async function setup() {
  const f = await createFicha(db, USER_A, 'Hipertrofia')
  const [a] = await listTreinos(db, f.id)
  await updateTreino(db, a.id, { name: 'Peito', color: 'ocre' })
  await addTreino(db, USER_A, f.id)
  const ex = await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
  return { a, ex }
}

describe('sessions', () => {
  it('começa em andamento com a foto do treino no dia', async () => {
    const { a } = await setup()
    const s = await startSession(db, a.id)
    expect(s).toMatchObject({ status: 'in_progress', letter: 'A', treinoName: 'Peito', color: 'ocre', fichaSize: 2, countsInQueue: true })
    expect(s.localDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect((await currentSession(db))?.id).toBe(s.id)
  })

  it('com um treino em andamento, começar devolve o mesmo (retomar)', async () => {
    const { a } = await setup()
    const s1 = await startSession(db, a.id)
    const s2 = await startSession(db, a.id)
    expect(s2.id).toBe(s1.id)
    expect(await db.sessions.count()).toBe(1)
  })

  it('treino sem exercícios não começa', async () => {
    const f = await createFicha(db, USER_A, 'Vazia')
    const [a] = await listTreinos(db, f.id)
    await expect(startSession(db, a.id)).rejects.toThrow('ainda não tem exercícios')
  })
})

describe('setLogs', () => {
  it('registra séries e aquecimento em ordem', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    await logSet(db, s.id, ex, { w: 30, r: 10, warmup: true })
    await logSet(db, s.id, ex, { w: 60, r: 9 })
    const logs = await sessionLogs(db, s.id)
    expect(logs.map((l) => [l.position, l.weightKg, l.reps, l.isWarmup])).toEqual([[0, 30, 10, true], [1, 60, 9, false]])
    expect(logs[1]).toMatchObject({ exerciseRef: 'lib:supino-reto', exerciseName: 'Supino reto', recordKind: 'none' })
  })

  it('corrige, remove e não aceita valores inválidos', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    const l = await logSet(db, s.id, ex, { w: 60, r: 9 })
    await correctSet(db, l.id, { w: 62.5, r: 8 })
    expect(await db.setLogs.get(l.id)).toMatchObject({ weightKg: 62.5, reps: 8 })
    await expect(correctSet(db, l.id, { w: -1, r: 8 })).rejects.toThrow('negativa')
    await expect(logSet(db, s.id, ex, { w: 60, r: 0 })).rejects.toThrow('1 repetição')
    await removeSet(db, l.id)
    expect(await sessionLogs(db, s.id)).toEqual([])
  })

  it('série de treino concluído não muda', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    const l = await logSet(db, s.id, ex, { w: 60, r: 9 })
    await db.sessions.update(s.id, { status: 'done' })
    await expect(correctSet(db, l.id, { w: 70, r: 9 })).rejects.toThrow('já concluído')
    await expect(removeSet(db, l.id)).rejects.toThrow('já concluído')
    await expect(logSet(db, s.id, ex, { w: 60, r: 9 })).rejects.toThrow('já concluído')
  })

  it('"última vez" vem do treino concluído anterior', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    await logSet(db, s.id, ex, { w: 60, r: 9 })
    await logSet(db, s.id, ex, { w: 60, r: 8 })
    expect(await lastTimeFor(db, 'lib:supino-reto')).toEqual([])
    await db.sessions.update(s.id, { status: 'done', finishedAt: new Date().toISOString() })
    expect(await lastTimeFor(db, 'lib:supino-reto')).toEqual([{ w: 60, r: 9 }, { w: 60, r: 8 }])
  })
})

describe('finishSession', () => {
  const answers = { effort: 4, energy: 'disposto' as const, pain: [], note: '  dormi bem ' }

  it('grava done, término, respostas e complete; a última vez passa a ser este treino', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    for (let i = 0; i < 3; i++) await logSet(db, s.id, ex, { w: 62.5, r: 8 })
    const done = await finishSession(db, s.id, answers)
    expect(done).toMatchObject({ status: 'done', complete: true, effort: 4, energy: 'disposto', pain: [], note: 'dormi bem', countsInQueue: true })
    expect(done.finishedAt).not.toBeNull()
    expect(await currentSession(db)).toBeUndefined()
    expect(await lastTimeFor(db, 'lib:supino-reto')).toEqual([{ w: 62.5, r: 8 }, { w: 62.5, r: 8 }, { w: 62.5, r: 8 }])
  })

  it('com séries abertas fica incompleto; pular respostas guarda null', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    await logSet(db, s.id, ex, { w: 60, r: 9 })
    const done = await finishSession(db, s.id, { effort: null, energy: null, pain: null, note: null })
    expect(done).toMatchObject({ complete: false, effort: null, energy: null, pain: null, note: null })
  })

  it('sem série de trabalho não salva', async () => {
    const { a, ex } = await setup()
    const s = await startSession(db, a.id)
    await logSet(db, s.id, ex, { w: 30, r: 10, warmup: true })
    await expect(finishSession(db, s.id, answers)).rejects.toThrow('Registre ao menos uma série para finalizar')
  })

  it('volume do último treino igual', async () => {
    const { a, ex } = await setup()
    const s1 = await startSession(db, a.id)
    await logSet(db, s1.id, ex, { w: 60, r: 10 })
    await finishSession(db, s1.id, answers)
    const s2 = await startSession(db, a.id)
    expect(await previousVolume(db, s2)).toBe(600)
  })
})
