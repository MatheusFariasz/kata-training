// O que a sincronização precisa da nuvem. Em produção é o Supabase (supabase.ts); nos testes, uma nuvem falsa.
import type { Row } from '../../core/types'
import type { Local, SyncTable } from '../db'

/** Linha como a nuvem guarda: snake_case. */
export type ServerRow = Record<string, unknown>

export interface SyncClient {
  /** insert ... on conflict (id) do update, em lote. */
  upsert(table: string, rows: ServerRow[]): Promise<void>
  /** update de uma linha pelo id (perfil: nasce na nuvem e o aparelho não pode inserir). */
  update(table: string, id: string, row: ServerRow): Promise<void>
  /** Linhas com updated_at > cursor, em ordem de updated_at. */
  pull(table: string, cursor: string | null, limit: number): Promise<ServerRow[]>
}

const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const toCamel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())

export const serverTable = (t: SyncTable): string => toSnake(t)

/** Aparelho → nuvem: tira os campos que a nuvem define (updated_at) ou não tem. */
export function toServer(table: SyncTable, row: Local<Row>): ServerRow {
  const out: ServerRow = {}
  for (const [k, v] of Object.entries(row)) {
    if (k === 'localUpdatedAt' || k === 'updatedAt') continue
    if (table === 'profiles' && k === 'userId') continue
    out[toSnake(k)] = v
  }
  return out
}

/** Nuvem → aparelho. */
export function fromServer(table: SyncTable, row: ServerRow): Local<Row> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) out[toCamel(k)] = v
  if (table === 'profiles') out.userId = out.id
  out.localUpdatedAt = out.updatedAt
  return out as unknown as Local<Row>
}
