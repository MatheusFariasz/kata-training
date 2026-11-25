import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { closeAccountDb, currentDb, knownAccounts, openAccountDb } from './db'

const A = '11111111-1111-1111-1111-111111111111'
const B = '22222222-2222-2222-2222-222222222222'

afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

const ficha = (id: string, userId: string) => ({
  id,
  userId,
  name: 'Ficha',
  startedOn: '2026-11-01',
  isActive: true,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
  deletedAt: null,
  localUpdatedAt: '2026-11-01T10:00:00Z',
})

describe('banco por conta', () => {
  it('abre o banco com o nome kata-<userId>', async () => {
    const db = await openAccountDb(A)
    expect(db.name).toBe(`kata-${A}`)
    expect(db.isOpen()).toBe(true)
    expect(currentDb()).toBe(db)
  })

  it('tem as tabelas do modelo e as locais', async () => {
    const db = await openAccountDb(A)
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      ['customExercises', 'fichaExercises', 'fichas', 'outbox', 'profiles', 'sessions', 'setLogs', 'syncState', 'treinos'].sort(),
    )
  })

  it('contas ficam isoladas: B não vê os dados de A', async () => {
    const a = await openAccountDb(A)
    await a.fichas.add(ficha('f1', A))
    closeAccountDb()
    const b = await openAccountDb(B)
    expect(await b.fichas.count()).toBe(0)
  })

  it('kata-accounts registra os ids que já entraram, sem repetir', async () => {
    await openAccountDb(A)
    await openAccountDb(B)
    await openAccountDb(A)
    expect((await knownAccounts()).sort()).toEqual([A, B])
  })

  it('abrir outra conta fecha a anterior', async () => {
    const a = await openAccountDb(A)
    await openAccountDb(B)
    expect(a.isOpen()).toBe(false)
  })

  it('sair fecha o banco sem apagar os dados', async () => {
    const a = await openAccountDb(A)
    await a.fichas.add(ficha('f1', A))
    closeAccountDb()
    expect(a.isOpen()).toBe(false)
    expect(currentDb()).toBeNull()
    expect(await Dexie.exists(`kata-${A}`)).toBe(true)
    const again = await openAccountDb(A)
    expect(await again.fichas.get('f1')).toMatchObject({ name: 'Ficha' })
  })

  it('currentDb sem conta aberta é null', () => {
    expect(currentDb()).toBeNull()
  })
})
