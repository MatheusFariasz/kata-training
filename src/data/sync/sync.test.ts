import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { newRow, removeRow, saveRow } from '../repos/base'
import { pullChanges } from './pull'
import { pushOutbox } from './push'
import type { ServerRow, SyncClient } from './client'

const A = '11111111-1111-1111-1111-111111111111'
let db: KataDb

beforeEach(async () => {
  db = await openAccountDb(A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

/** Nuvem simulada: guarda linhas por tabela e carimba updated_at crescente. */
function fakeCloud() {
  const tables = new Map<string, Map<string, ServerRow>>()
  let clock = Date.parse('2026-11-22T10:00:00Z')
  const calls: { op: string; table: string; n: number }[] = []
  let failNext = 0
  const t = (name: string) => tables.get(name) ?? tables.set(name, new Map()).get(name)!
  const stamp = () => new Date((clock += 1000)).toISOString()
  const client: SyncClient = {
    async upsert(table, rows) {
      if (failNext > 0) {
        failNext--
        throw new Error('sem rede')
      }
      calls.push({ op: 'upsert', table, n: rows.length })
      for (const r of rows) t(table).set(r.id as string, { ...t(table).get(r.id as string), ...r, updated_at: stamp() })
    },
    async update(table, id, row) {
      if (failNext > 0) {
        failNext--
        throw new Error('sem rede')
      }
      calls.push({ op: 'update', table, n: 1 })
      const cur = t(table).get(id)
      if (cur) t(table).set(id, { ...cur, ...row, updated_at: stamp() })
    },
    async pull(table, cursor, limit) {
      return [...t(table).values()]
        .filter((r) => !cursor || (r.updated_at as string) > cursor)
        .sort((a, b) => ((a.updated_at as string) < (b.updated_at as string) ? -1 : 1))
        .slice(0, limit)
    },
  }
  return {
    client,
    calls,
    table: t,
    stamp,
    failTimes: (n: number) => {
      failNext = n
    },
  }
}

const ficha = (name = 'Ficha') => ({ ...newRow(A), name, startedOn: '2026-11-01', isActive: false })
const treino = (fichaId: string) => ({ ...newRow(A), fichaId, position: 0, name: 'Peito', color: 'anil' as const })

describe('pushOutbox', () => {
  it('envia na ordem de dependência das tabelas, em snake_case, e limpa a fila', async () => {
    const cloud = fakeCloud()
    const f = ficha()
    await saveRow(db, 'treinos', treino(f.id))
    await saveRow(db, 'fichas', f)
    await pushOutbox(db, cloud.client)
    expect(cloud.calls.map((c) => c.table)).toEqual(['fichas', 'treinos'])
    const sent = cloud.table('fichas').get(f.id)!
    expect(sent).toMatchObject({ id: f.id, user_id: A, name: 'Ficha', started_on: '2026-11-01', is_active: false, deleted_at: null })
    expect(sent).not.toHaveProperty('local_updated_at')
    expect(await db.outbox.count()).toBe(0)
  })

  it('a ficha que sai de uso sobe antes da que entra (só uma em uso no servidor)', async () => {
    const cloud = fakeCloud()
    const nova = ficha('Nova')
    const velha = { ...ficha('Velha'), isActive: true }
    await saveRow(db, 'fichas', velha)
    await pushOutbox(db, cloud.client)
    await saveRow(db, 'fichas', nova)
    await saveRow(db, 'fichas', { ...nova, isActive: true })
    await saveRow(db, 'fichas', { ...velha, isActive: false })
    let order: unknown[] = []
    const original = cloud.client.upsert
    cloud.client.upsert = async (table, rows) => {
      order = rows.map((r) => r.name)
      await original(table, rows)
    }
    await pushOutbox(db, cloud.client)
    expect(order).toEqual(['Velha', 'Nova'])
  })

  it('manda em lotes de até 500 linhas', async () => {
    const cloud = fakeCloud()
    await db.transaction('rw', db.fichas, db.outbox, async () => {
      for (let i = 0; i < 1201; i++) await saveRow(db, 'fichas', ficha(`F${i}`))
    })
    await pushOutbox(db, cloud.client)
    expect(cloud.calls.map((c) => c.n)).toEqual([500, 500, 201])
  })

  it('falha de rede mantém tudo na fila', async () => {
    const cloud = fakeCloud()
    await saveRow(db, 'fichas', ficha())
    cloud.failTimes(1)
    await expect(pushOutbox(db, cloud.client)).rejects.toThrow('sem rede')
    expect(await db.outbox.count()).toBe(1)
  })

  it('perfil vai por update (o perfil nasce na nuvem) e sem user_id', async () => {
    const cloud = fakeCloud()
    cloud.table('profiles').set(A, { id: A, name: 'Ana', updated_at: '2026-11-22T09:00:00Z' })
    const p = {
      ...newRow(A), id: A, name: 'Ana Souza', bodyWeightKg: null, restS: 90, restWarmS: 45, vibration: true,
      sound: true, soundSet: true, soundRest: true, soundRecord: true, volume: 100, textSize: 'md' as const, quotes: true, theme: 'system' as const, tipsSeen: [], todayPick: null,
    }
    await saveRow(db, 'profiles', p)
    await pushOutbox(db, cloud.client)
    expect(cloud.calls).toEqual([{ op: 'update', table: 'profiles', n: 1 }])
    expect(cloud.table('profiles').get(A)).toMatchObject({ name: 'Ana Souza', rest_s: 90 })
    expect(cloud.table('profiles').get(A)).not.toHaveProperty('user_id')
  })

  it('edição feita durante o envio continua na fila', async () => {
    const cloud = fakeCloud()
    const f = ficha()
    await saveRow(db, 'fichas', f)
    const original = cloud.client.upsert
    cloud.client.upsert = async (table, rows) => {
      await saveRow(db, 'fichas', { ...f, name: 'Editada no meio' })
      await original(table, rows)
    }
    await pushOutbox(db, cloud.client)
    expect(await db.outbox.count()).toBe(1)
  })
})

describe('pullChanges', () => {
  it('baixa por tabela, converte para camelCase e guarda o cursor', async () => {
    const cloud = fakeCloud()
    const id = crypto.randomUUID()
    const at = cloud.stamp()
    cloud.table('fichas').set(id, { id, user_id: A, name: 'Da nuvem', started_on: '2026-10-01', is_active: true, created_at: at, updated_at: at, deleted_at: null })
    await pullChanges(db, cloud.client)
    expect(await db.fichas.get(id)).toMatchObject({ name: 'Da nuvem', startedOn: '2026-10-01', isActive: true, updatedAt: at })
    expect((await db.syncState.get('fichas'))?.cursor).toBe(at)
  })

  it('só pede o que mudou depois do cursor', async () => {
    const cloud = fakeCloud()
    const spy = vi.spyOn(cloud.client, 'pull')
    await db.syncState.put({ table: 'fichas', cursor: '2026-11-22T10:00:05.000Z', lastPushAt: null })
    await pullChanges(db, cloud.client)
    expect(spy).toHaveBeenCalledWith('fichas', '2026-11-22T10:00:05.000Z', 1000)
  })

  it('pagina quando vem a página cheia', async () => {
    const cloud = fakeCloud()
    for (let i = 0; i < 1500; i++) {
      const id = crypto.randomUUID()
      const at = cloud.stamp()
      cloud.table('fichas').set(id, { id, user_id: A, name: `F${i}`, started_on: '2026-10-01', is_active: false, created_at: at, updated_at: at, deleted_at: null })
    }
    await pullChanges(db, cloud.client)
    expect(await db.fichas.count()).toBe(1500)
  })

  it('a última edição vence: a da nuvem substitui a local já enviada', async () => {
    const cloud = fakeCloud()
    const f = ficha('Local')
    await saveRow(db, 'fichas', f)
    await pushOutbox(db, cloud.client)
    await cloud.client.upsert('fichas', [{ ...cloud.table('fichas').get(f.id)!, name: 'Outro aparelho' }])
    await pullChanges(db, cloud.client)
    expect((await db.fichas.get(f.id))?.name).toBe('Outro aparelho')
  })

  it('edição local ainda não enviada não é sobrescrita (ela é a mais nova e sobe depois)', async () => {
    const cloud = fakeCloud()
    const f = ficha('Antiga')
    await saveRow(db, 'fichas', f)
    await pushOutbox(db, cloud.client)
    await saveRow(db, 'fichas', { ...f, name: 'Nova local' })
    await pullChanges(db, cloud.client)
    expect((await db.fichas.get(f.id))?.name).toBe('Nova local')
  })

  it('apagado vence edição antiga', async () => {
    const cloud = fakeCloud()
    const f = ficha('X')
    await saveRow(db, 'fichas', f)
    await pushOutbox(db, cloud.client)
    await saveRow(db, 'fichas', { ...f, name: 'Edição antiga' })
    await cloud.client.upsert('fichas', [{ ...cloud.table('fichas').get(f.id)!, deleted_at: '2026-11-22T11:00:00Z' }])
    await pullChanges(db, cloud.client)
    expect((await db.fichas.get(f.id))?.deletedAt).toBe('2026-11-22T11:00:00Z')
    expect(await db.outbox.count()).toBe(0)
  })

  it('apagar local ainda não enviado continua apagado', async () => {
    const cloud = fakeCloud()
    const f = ficha('X')
    await saveRow(db, 'fichas', f)
    await pushOutbox(db, cloud.client)
    await removeRow(db, 'fichas', f.id)
    await pullChanges(db, cloud.client)
    expect((await db.fichas.get(f.id))?.deletedAt).not.toBeNull()
  })
})
