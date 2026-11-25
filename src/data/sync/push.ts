// Envio da fila (research R3): por tabela, na ordem de dependência, em lotes de até 500.
// Um item só sai da fila se a linha não mudou durante o envio; se mudou, a edição nova sobe na próxima vez.
import type { Row } from '../../core/types'
import { SYNC_TABLES, type KataDb, type Local } from '../db'
import { serverTable, toServer, type SyncClient } from './client'

export const PUSH_BATCH = 500

/**
 * Linha que ocupa uma vaga única no servidor (uma ficha em uso, um treino em andamento por conta).
 * No mesmo lote, quem libera a vaga sobe antes de quem ocupa, senão o índice único recusa.
 */
const holdsSlot = (table: string, r: Record<string, unknown>): boolean =>
  !r.deleted_at &&
  ((table === 'fichas' && r.is_active === true) || (table === 'sessions' && r.status === 'in_progress'))

export async function pushOutbox(db: KataDb, client: SyncClient): Promise<number> {
  const items = await db.outbox.orderBy('seq').toArray()
  let sent = 0
  for (const table of SYNC_TABLES) {
    const mine = items.filter((i) => i.table === table)
    for (let i = 0; i < mine.length; i += PUSH_BATCH) {
      const batch = mine.slice(i, i + PUSH_BATCH)
      const rows = (await db.table(table).bulkGet(batch.map((b) => b.rowId))) as (Local<Row> | undefined)[]
      const snapshot = new Map(rows.filter((r): r is Local<Row> => !!r).map((r) => [r.id, JSON.stringify(r)]))
      const payload = [...snapshot.keys()]
        .map((id) => toServer(table, JSON.parse(snapshot.get(id)!)))
        .sort((a, b) => Number(holdsSlot(table, a)) - Number(holdsSlot(table, b)))
      if (table === 'profiles') {
        for (const p of payload) await client.update(serverTable(table), p.id as string, p)
      } else if (payload.length) {
        await client.upsert(serverTable(table), payload)
      }
      await db.transaction('rw', db.table(table), db.outbox, async () => {
        for (const item of batch) {
          const now = (await db.table(table).get(item.rowId)) as Local<Row> | undefined
          const unchanged = !now || JSON.stringify(now) === snapshot.get(item.rowId)
          if (unchanged && item.seq !== undefined) await db.outbox.delete(item.seq)
        }
      })
      sent += payload.length
    }
  }
  if (sent) {
    const now = new Date().toISOString()
    await db.transaction('rw', db.syncState, async () => {
      for (const table of SYNC_TABLES) {
        const s = await db.syncState.get(table)
        await db.syncState.put({ table, cursor: s?.cursor ?? null, lastPushAt: now })
      }
    })
  }
  return sent
}
