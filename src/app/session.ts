// Estado global do app: login, sincronização e o que as guardas precisam do banco local.
import { useSyncExternalStore } from 'react'
import { createAuth, type Auth, type AuthState } from '../data/auth'
import { currentDb, type KataDb, type SyncTable } from '../data/db'
import { takeGoogleReturn } from '../data/googleLogin'
import { onLocalWrite } from '../data/repos/base'
import { supabase, supabaseSyncClient } from '../data/supabase'
import { pullChanges } from '../data/sync/pull'
import { pushOutbox } from '../data/sync/push'
import { createSyncScheduler, type SyncScheduler } from '../data/sync/scheduler'
import { useLiveQuery } from '../data/useLiveQuery'
import { authMessage } from '../features/entrada/authMessage'
import { toast } from '../ui/Toast'
import type { GuardState } from './guards'

let auth: Auth | null = null
let sync: SyncScheduler | null = null
let pushSoon: ReturnType<typeof setTimeout> | undefined

/**
 * Marca no banco da conta que a primeira sincronização já foi tentada. Sem ficha no aparelho, a
 * guarda espera esta marca: quem entra num celular novo não vê "Monte sua ficha" antes de baixar a
 * dele. A marca é gravada depois dos dados baixados, então a guarda vê as duas coisas juntas.
 */
const FIRST_SYNC = '_first_sync' as SyncTable
async function markAttempted(db: KataDb) {
  if (!(await db.syncState.get(FIRST_SYNC))) await db.syncState.put({ table: FIRST_SYNC, cursor: null, lastPushAt: null })
}

/** Depois de gravar, envia em seguida (agrupa as gravações de um mesmo toque). */
const LOCAL_WRITE_DELAY_MS = 800

export function getAuth(): Auth {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
  auth ??= createAuth(
    supabase().auth,
    async () => {
      const { error } = await supabase().functions.invoke('delete-account', { body: { confirm: 'EXCLUIR' } })
      if (error) throw error
    },
    clientId ? { clientId, go: (url) => location.assign(url) } : null,
  )
  return auth
}

/** Liga o login e, com conta aberta, a sincronização. Chamado uma vez no main. */
export async function startApp(): Promise<void> {
  // Antes do getAuth: o cliente do Supabase também lê o endereço ao ser criado.
  const google = takeGoogleReturn()
  const a = getAuth()
  a.listen()
  onLocalWrite(() => {
    clearTimeout(pushSoon)
    pushSoon = setTimeout(() => void sync?.trigger(), LOCAL_WRITE_DELAY_MS)
  })
  a.store.subscribe((s, prev) => {
    if (s.userId === prev.userId) return
    sync?.stop()
    sync = null
    if (s.status === 'signedIn') {
      const client = supabaseSyncClient()
      sync = createSyncScheduler({
        run: async () => {
          const db = currentDb()
          try {
            if (!db || !navigator.onLine) throw new Error('offline')
            await pushOutbox(db, client)
            await pullChanges(db, client)
          } finally {
            if (db) await markAttempted(db).catch(() => undefined)
          }
        },
      })
      sync.start()
    }
  })
  if (google?.kind === 'token') {
    try {
      return await a.finishGoogle(google.idToken, google.nonce)
    } catch (e) {
      toast.show({ text: authMessage(e) })
    }
  } else if (google?.kind === 'failed') toast.show({ text: authMessage(null) })
  await a.init()
}

export const syncNow = () => sync?.trigger()

export function useAuthState(): AuthState {
  const a = getAuth()
  return useSyncExternalStore(a.store.subscribe, a.store.getState)
}

/** O que as guardas das rotas precisam saber. */
export function useGuardState(): GuardState {
  const s = useAuthState()
  const live = useLiveQuery(async () => {
    const db = currentDb()
    if (!db) return null
    const hasFicha = (await db.fichas.filter((f) => f.isActive && !f.deletedAt).count()) > 0
    const inProgress = (await db.sessions.where('status').equals('in_progress').filter((x) => !x.deletedAt).count()) > 0
    // Já terminou uma sincronização neste aparelho (abrir sem rede depois funciona). O cursor de uma
    // tabela não serve: o perfil baixa antes das fichas e a guarda veria "sem ficha" no meio.
    const synced = !!(await db.syncState.get(FIRST_SYNC))
    return { hasFicha, inProgress, synced }
  }, [s.userId])
  const data = live.status === 'ok' ? live.data : null
  const hasFicha = !data ? null : data.hasFicha ? true : data.synced ? false : null
  return { status: s.status, hasFicha, inProgress: data?.inProgress ?? null }
}
