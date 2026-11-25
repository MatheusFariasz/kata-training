// Recebimento por cursor (research R3): linhas com updated_at maior que o último visto, por tabela.
// Conflito: vale a última edição. A nuvem substitui a cópia local, exceto quando há edição local
// ainda não enviada (ela é mais nova e sobe no próximo envio). Linha apagada na nuvem sempre vence.
import type { Row } from '../../core/types'
import { SYNC_TABLES, type KataDb, type Local } from '../db'
import { fromServer, serverTable, type SyncClient } from './client'

export const PULL_PAGE = 1000

export async function pullChanges(db: KataDb, client: SyncClient): Promise<number> {
  let received = 0
  for (const table of SYNC_TABLES) {
    let cursor = (await db.syncState.get(table))?.cursor ?? null
    for (;;) {
      const page = await client.pull(serverTable(table), cursor, PULL_PAGE)
      if (!page.length) break
      await db.transaction('rw', db.table(table), db.outbox, db.syncState, async () => {
        for (const server of page) {
          const row = fromServer(table, server) as Local<Row>
          const pending = await db.outbox.where('[table+rowId]').equals([table, row.id]).first()
          if (row.deletedAt) {
            await db.table(table).put(row)
            if (pending?.seq !== undefined) await db.outbox.delete(pending.seq)
          } else if (!pending) {
            await db.table(table).put(row)
          }
        }
        cursor = page[page.length - 1].updated_at as string
        const s = await db.syncState.get(table)
        await db.syncState.put({ table, cursor, lastPushAt: s?.lastPushAt ?? null })
      })
      received += page.length
      if (page.length < PULL_PAGE) break
    }
  }
  return received
}
