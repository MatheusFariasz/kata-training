// Cliente do Supabase. Só a URL e a chave pública (publishable) entram no app: o repositório é público.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { SyncClient } from './sync/client'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (client) return client
  if (!url || !key) throw new Error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env.local')
  client = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  })
  return client
}

/** A sincronização falando com o Supabase (operações diretas de contracts/edge-functions.md). */
export function supabaseSyncClient(sb: SupabaseClient = supabase()): SyncClient {
  return {
    async upsert(table, rows) {
      const { error } = await sb.from(table).upsert(rows, { onConflict: 'id' })
      if (error) throw error
    },
    async update(table, id, row) {
      const { error } = await sb.from(table).update(row).eq('id', id)
      if (error) throw error
    },
    async pull(table, cursor, limit) {
      let q = sb.from(table).select('*').order('updated_at', { ascending: true }).limit(limit)
      if (cursor) q = q.gt('updated_at', cursor)
      const { data, error } = await q
      if (error) throw error
      return data ?? []
    },
  }
}
