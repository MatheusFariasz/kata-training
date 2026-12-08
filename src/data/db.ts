// Banco do aparelho: um Dexie por conta, `kata-<userId>` (research R1, R2).
// Sair só fecha o banco; os dados e a fila de envio ficam para quando a pessoa entrar de novo.
import Dexie, { type EntityTable } from 'dexie'
import type { CustomExercise, Ficha, FichaExercise, Profile, Session, SetLog, Treino } from '../core/types'

/** Linha guardada no aparelho: o modelo + a hora local da última edição (ordena a fila). */
export type Local<T> = T & { localUpdatedAt: string }

/** Tabelas que vão para a nuvem, na ordem de dependência do envio (research R3). */
export const SYNC_TABLES = ['profiles', 'fichas', 'treinos', 'customExercises', 'fichaExercises', 'sessions', 'setLogs'] as const
export type SyncTable = (typeof SYNC_TABLES)[number]

/** Tipo da linha de cada tabela sincronizada. */
export interface SyncRows {
  profiles: Profile
  fichas: Ficha
  treinos: Treino
  customExercises: CustomExercise
  fichaExercises: FichaExercise
  sessions: Session
  setLogs: SetLog
}

export type OutboxOp = 'upsert' | 'delete'

export interface OutboxItem {
  seq?: number
  table: SyncTable
  rowId: string
  op: OutboxOp
}

export interface SyncState {
  table: SyncTable
  /** Maior updated_at do servidor já recebido. */
  cursor: string | null
  lastPushAt: string | null
}

export class KataDb extends Dexie {
  profiles!: EntityTable<Local<Profile>, 'id'>
  fichas!: EntityTable<Local<Ficha>, 'id'>
  treinos!: EntityTable<Local<Treino>, 'id'>
  customExercises!: EntityTable<Local<CustomExercise>, 'id'>
  fichaExercises!: EntityTable<Local<FichaExercise>, 'id'>
  sessions!: EntityTable<Local<Session>, 'id'>
  setLogs!: EntityTable<Local<SetLog>, 'id'>
  outbox!: EntityTable<OutboxItem, 'seq'>
  syncState!: EntityTable<SyncState, 'table'>

  readonly userId: string

  constructor(userId: string) {
    super(`kata-${userId}`)
    this.userId = userId
    this.version(1).stores({
      profiles: 'id',
      fichas: 'id, isActive',
      treinos: 'id, fichaId',
      customExercises: 'id',
      fichaExercises: 'id, treinoId, exerciseRef',
      sessions: 'id, status, localDate, treinoId',
      setLogs: 'id, sessionId, [exerciseRef+loggedAt]',
      outbox: '++seq, [table+rowId]',
      syncState: 'table',
    })
  }
}

class AccountsDb extends Dexie {
  accounts!: EntityTable<{ id: string; lastSeenAt: string }, 'id'>
  constructor() {
    super('kata-accounts')
    this.version(1).stores({ accounts: 'id' })
  }
}

let current: KataDb | null = null

/** Abre (ou cria) o banco da conta e fecha o de outra conta que estivesse aberto. */
export async function openAccountDb(userId: string): Promise<KataDb> {
  if (current && current.name === `kata-${userId}` && current.isOpen()) return current
  closeAccountDb()
  const db = new KataDb(userId)
  await db.open()
  current = db
  const accounts = new AccountsDb()
  try {
    await accounts.accounts.put({ id: userId, lastSeenAt: new Date().toISOString() })
  } finally {
    accounts.close()
  }
  return db
}

/** Sair: fecha o banco sem apagar nada. */
export function closeAccountDb(): void {
  current?.close()
  current = null
}

export const currentDb = (): KataDb | null => current

/** Excluir a conta: apaga o banco `kata-<userId>` do aparelho e tira o id de `kata-accounts`. */
export async function deleteAccountDb(userId: string): Promise<void> {
  if (current?.userId === userId) closeAccountDb()
  await Dexie.delete(`kata-${userId}`)
  const accounts = new AccountsDb()
  try {
    await accounts.accounts.delete(userId)
  } finally {
    accounts.close()
  }
}

/** Ids das contas que já entraram neste aparelho. */
export async function knownAccounts(): Promise<string[]> {
  const accounts = new AccountsDb()
  try {
    return (await accounts.accounts.toArray()).map((a) => a.id)
  } finally {
    accounts.close()
  }
}
