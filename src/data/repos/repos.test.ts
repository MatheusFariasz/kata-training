import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useFakeNow } from '../../test/setup'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { getLive, listLive, newRow, onLocalWrite, removeRow, saveRow } from './base'

const A = '11111111-1111-1111-1111-111111111111'
let db: KataDb

beforeEach(async () => {
  db = await openAccountDb(A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

const ficha = (name = 'Ficha') => ({ ...newRow(A), name, startedOn: '2026-11-01', isActive: false })

describe('newRow', () => {
  it('gera id, dono e datas', () => {
    useFakeNow('2026-11-22T10:00:00Z')
    const r = newRow(A)
    expect(r.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(r).toMatchObject({ userId: A, createdAt: '2026-11-22T10:00:00.000Z', deletedAt: null })
    expect(newRow(A).id).not.toBe(r.id)
  })
})

describe('saveRow', () => {
  it('grava a linha e o item da fila juntos', async () => {
    const f = ficha()
    await saveRow(db, 'fichas', f)
    expect(await db.fichas.get(f.id)).toMatchObject({ name: 'Ficha' })
    expect(await db.outbox.toArray()).toEqual([{ seq: 1, table: 'fichas', rowId: f.id, op: 'upsert' }])
  })

  it('marca a hora local da edição', async () => {
    useFakeNow('2026-11-22T10:00:00Z')
    const f = ficha()
    await saveRow(db, 'fichas', f)
    expect((await db.fichas.get(f.id))?.localUpdatedAt).toBe('2026-11-22T10:00:00.000Z')
  })

  it('se a fila falha, a linha também não é gravada', async () => {
    db.outbox.hook('creating', () => {
      throw new Error('falha simulada')
    })
    const f = ficha()
    await expect(saveRow(db, 'fichas', f)).rejects.toThrow('falha simulada')
    expect(await db.fichas.get(f.id)).toBeUndefined()
  })

  it('editar a mesma linha duas vezes deixa um só item na fila', async () => {
    const f = ficha()
    await saveRow(db, 'fichas', f)
    await saveRow(db, 'fichas', { ...f, name: 'Outra' })
    expect(await db.outbox.count()).toBe(1)
    expect((await db.fichas.get(f.id))?.name).toBe('Outra')
  })
})

describe('removeRow', () => {
  it('apagar preenche deletedAt e vai para a fila', async () => {
    useFakeNow('2026-11-22T10:00:00Z')
    const f = ficha()
    await saveRow(db, 'fichas', f)
    await db.outbox.clear()
    await removeRow(db, 'fichas', f.id)
    expect((await db.fichas.get(f.id))?.deletedAt).toBe('2026-11-22T10:00:00.000Z')
    expect(await db.outbox.toArray()).toMatchObject([{ table: 'fichas', rowId: f.id, op: 'upsert' }])
  })

  it('apagar linha que não existe não faz nada', async () => {
    await removeRow(db, 'fichas', 'nao-existe')
    expect(await db.outbox.count()).toBe(0)
  })
})

describe('leituras', () => {
  it('ignoram as linhas apagadas', async () => {
    const a = ficha('A')
    const b = ficha('B')
    await saveRow(db, 'fichas', a)
    await saveRow(db, 'fichas', b)
    await removeRow(db, 'fichas', a.id)
    expect((await listLive(db, 'fichas')).map((f) => f.name)).toEqual(['B'])
    expect(await getLive(db, 'fichas', a.id)).toBeUndefined()
    expect((await getLive(db, 'fichas', b.id))?.name).toBe('B')
  })
})

describe('onLocalWrite', () => {
  it('avisa depois de gravar e depois de apagar', async () => {
    const calls: string[] = []
    const off = onLocalWrite(() => calls.push('w'))
    const f = ficha()
    await saveRow(db, 'fichas', f)
    await removeRow(db, 'fichas', f.id)
    await new Promise((r) => setTimeout(r, 0))
    expect(calls).toEqual(['w', 'w'])
    off()
    await saveRow(db, 'fichas', ficha())
    await new Promise((r) => setTimeout(r, 0))
    expect(calls).toHaveLength(2)
  })
})
