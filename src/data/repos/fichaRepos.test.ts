import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeSession, USER_A } from '../../test/factories'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { saveRow } from './base'
import { createCustom, listCustom } from './customExercises'
import { addExercise, listExercises, removeExercise, updateExercise } from './fichaExercises'
import { activateFicha, activeFicha, BLOCKED_BY_WORKOUT, copyActiveFicha, createFicha, createFichaPronta, listFichas, renameFicha } from './fichas'
import { fichaPronta } from '../../core/fichaPronta'
import { addTreino, deleteTreino, listTreinos, updateTreino } from './treinos'

let db: KataDb

beforeEach(async () => {
  db = await openAccountDb(USER_A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('fichas', () => {
  it('criar põe a nova em uso com um treino A e guarda a anterior', async () => {
    const f1 = await createFicha(db, USER_A, 'Primeira')
    const f2 = await createFicha(db, USER_A, 'Segunda')
    expect((await activeFicha(db))?.id).toBe(f2.id)
    expect((await db.fichas.get(f1.id))?.isActive).toBe(false)
    expect(await listTreinos(db, f2.id)).toEqual([expect.objectContaining({ position: 0, name: 'Novo treino' })])
    expect((await listFichas(db)).map((f) => f.name)).toEqual(['Segunda', 'Primeira'])
  })

  it('ativar uma guardada deixa só uma em uso', async () => {
    const f1 = await createFicha(db, USER_A, 'Primeira')
    await createFicha(db, USER_A, 'Segunda')
    await activateFicha(db, f1.id)
    const active = (await db.fichas.toArray()).filter((f) => f.isActive)
    expect(active.map((f) => f.id)).toEqual([f1.id])
  })

  it('copiar a atual mantém os exercícios com o mesmo exercise_ref', async () => {
    const f = await createFicha(db, USER_A, 'Hipertrofia')
    const [a] = await listTreinos(db, f.id)
    await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
    const copy = await copyActiveFicha(db, USER_A)
    expect(copy.name).toBe('Hipertrofia 2')
    const [ca] = await listTreinos(db, copy.id)
    expect(ca.id).not.toBe(a.id)
    expect(await listExercises(db, ca.id)).toEqual([expect.objectContaining({ exerciseRef: 'lib:supino-reto' })])
    expect((await activeFicha(db))?.id).toBe(copy.id)
  })

  it('trocar, copiar e criar são bloqueados com treino em andamento', async () => {
    const f1 = await createFicha(db, USER_A, 'Primeira')
    await createFicha(db, USER_A, 'Segunda')
    await saveRow(db, 'sessions', makeSession({ status: 'in_progress', finishedAt: null }))
    await expect(activateFicha(db, f1.id)).rejects.toThrow(BLOCKED_BY_WORKOUT)
    await expect(copyActiveFicha(db, USER_A)).rejects.toThrow(BLOCKED_BY_WORKOUT)
    await expect(createFicha(db, USER_A)).rejects.toThrow(BLOCKED_BY_WORKOUT)
  })

  it('ficha pronta grava treinos e exercícios em uso', async () => {
    const { ficha, treinoIds } = await createFichaPronta(db, USER_A, fichaPronta({ dias: 3, objetivo: 'Hipertrofia', experiencia: 'Começando agora' }))
    expect(ficha).toMatchObject({ name: 'Hipertrofia', isActive: true })
    expect((await listTreinos(db, ficha.id)).map((t) => [t.position, t.name, t.color])).toEqual([
      [0, 'Peito, ombro e tríceps', 'anil'], [1, 'Costas e bíceps', 'vermelhao'], [2, 'Pernas', 'pinheiro'],
    ])
    for (const id of treinoIds) expect(await listExercises(db, id)).toHaveLength(3)
  })

  it('renomear valida 1–40 caracteres', async () => {
    const f = await createFicha(db, USER_A, 'Primeira')
    await renameFicha(db, f.id, '  Força  ')
    expect((await db.fichas.get(f.id))?.name).toBe('Força')
    await expect(renameFicha(db, f.id, ' ')).rejects.toThrow('1 a 40')
  })
})

describe('treinos', () => {
  it('novo treino vem com a próxima letra e cor livre; para em 6', async () => {
    const f = await createFicha(db, USER_A)
    const b = await addTreino(db, USER_A, f.id)
    expect(b).toMatchObject({ position: 1, color: 'vermelhao' })
    for (let i = 0; i < 4; i++) await addTreino(db, USER_A, f.id)
    await expect(addTreino(db, USER_A, f.id)).rejects.toThrow('6 treinos')
  })

  it('excluir reposiciona e leva os exercícios; o último não sai', async () => {
    const f = await createFicha(db, USER_A)
    const [a] = await listTreinos(db, f.id)
    const b = await addTreino(db, USER_A, f.id)
    const c = await addTreino(db, USER_A, f.id)
    const e = await addExercise(db, USER_A, b.id, { ref: 'lib:remada-curvada', name: 'Remada curvada' })
    await deleteTreino(db, b.id)
    expect((await listTreinos(db, f.id)).map((t) => [t.id, t.position])).toEqual([[a.id, 0], [c.id, 1]])
    expect((await db.fichaExercises.get(e.id))?.deletedAt).not.toBeNull()
    await deleteTreino(db, c.id)
    await expect(deleteTreino(db, a.id)).rejects.toThrow('ao menos um treino')
  })

  it('edita nome e cor', async () => {
    const f = await createFicha(db, USER_A)
    const [a] = await listTreinos(db, f.id)
    await updateTreino(db, a.id, { name: 'Pernas', color: 'ocre' })
    expect(await db.treinos.get(a.id)).toMatchObject({ name: 'Pernas', color: 'ocre' })
  })
})

describe('exercícios da ficha', () => {
  it('entra com 3 × 8–12 e passo 2,5; editar mantém mín ≤ máx e não muda o exercise_ref', async () => {
    const f = await createFicha(db, USER_A)
    const [a] = await listTreinos(db, f.id)
    const e = await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
    expect(e).toMatchObject({ sets: 3, repMin: 8, repMax: 12, loadStep: 2.5, position: 0 })
    await updateExercise(db, e.id, { name: 'Supino do meu jeito', sets: 4, repMin: 10, repMax: 15, loadStep: 5, note: ' banco 3 ' })
    expect(await db.fichaExercises.get(e.id)).toMatchObject({
      name: 'Supino do meu jeito', exerciseRef: 'lib:supino-reto', sets: 4, repMin: 10, repMax: 15, loadStep: 5, note: 'banco 3',
    })
    await removeExercise(db, e.id)
    expect(await listExercises(db, a.id)).toEqual([])
  })

  it('exercício próprio reaproveita o mesmo nome', async () => {
    const c1 = await createCustom(db, USER_A, 'Remada no banco')
    const c2 = await createCustom(db, USER_A, 'remada  no BANCO')
    expect(c2.id).toBe(c1.id)
    expect(c1.ref).toBe(`custom:${c1.id}`)
    expect(await listCustom(db)).toHaveLength(1)
  })
})
