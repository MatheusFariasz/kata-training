// Base dos repositórios: toda gravação escreve a linha e o item da fila de envio na mesma transação.
// Apagar é lógico (deletedAt), para que o apagado chegue aos outros aparelhos.
import Dexie from 'dexie'
import type { Row } from '../../core/types'
import type { KataDb, Local, SyncRows, SyncTable } from '../db'

type RowOf<T extends SyncTable> = Local<SyncRows[T]>
type Input<T extends SyncTable> = SyncRows[T]

const nowIso = () => new Date().toISOString()

const writeListeners = new Set<() => void>()

/** Avisa a cada gravação local (a sincronização usa para enviar logo). Devolve a função de desligar. */
export function onLocalWrite(fn: () => void): () => void {
  writeListeners.add(fn)
  return () => writeListeners.delete(fn)
}

/** Avisa depois que a transação terminar, para não enviar algo que ainda pode ser desfeito. */
function notifyWrite() {
  const fire = () => writeListeners.forEach((fn) => fn())
  const tx = Dexie.currentTransaction
  if (tx) tx.on('complete', fire)
  else queueMicrotask(fire)
}

/** Campos comuns de uma linha nova. updatedAt local até a nuvem devolver o dela. */
export function newRow(userId: string): Row {
  const now = nowIso()
  return { id: crypto.randomUUID(), userId, createdAt: now, updatedAt: now, deletedAt: null }
}

async function enqueue(db: KataDb, table: SyncTable, rowId: string) {
  const pending = await db.outbox.where('[table+rowId]').equals([table, rowId]).first()
  if (!pending) await db.outbox.add({ table, rowId, op: 'upsert' })
}

/** Grava (cria ou substitui) a linha e coloca na fila de envio. */
export async function saveRow<T extends SyncTable>(db: KataDb, table: T, row: Input<T>): Promise<void> {
  await db.transaction('rw', db.table(table), db.outbox, async () => {
    await db.table(table).put({ ...row, localUpdatedAt: nowIso() })
    await enqueue(db, table, row.id)
    notifyWrite()
  })
}

/** Apaga de forma lógica: preenche deletedAt e coloca na fila. */
export async function removeRow(db: KataDb, table: SyncTable, id: string): Promise<void> {
  await db.transaction('rw', db.table(table), db.outbox, async () => {
    const row = (await db.table(table).get(id)) as Local<Row> | undefined
    if (!row || row.deletedAt) return
    const now = nowIso()
    await db.table(table).put({ ...row, deletedAt: now, localUpdatedAt: now })
    await enqueue(db, table, id)
    notifyWrite()
  })
}

/** Uma linha não apagada. */
export async function getLive<T extends SyncTable>(db: KataDb, table: T, id: string): Promise<RowOf<T> | undefined> {
  const row = (await db.table(table).get(id)) as (RowOf<T> & Row) | undefined
  return row && !row.deletedAt ? row : undefined
}

/** Todas as linhas não apagadas da tabela. */
export async function listLive<T extends SyncTable>(db: KataDb, table: T): Promise<RowOf<T>[]> {
  return (await db.table(table).filter((r: Row) => !r.deletedAt).toArray()) as RowOf<T>[]
}
