// Estado global do app: login, sincronização e o que as guardas precisam do banco local.
import { useSyncExternalStore } from 'react'
import { createAuth, type Auth, type AuthState } from '../data/auth'
import { currentDb } from '../data/db'
import { onLocalWrite } from '../data/repos/base'
import { supabase, supabaseSyncClient } from '../data/supabase'
import { pullChanges } from '../data/sync/pull'
import { pushOutbox } from '../data/sync/push'
import { createSyncScheduler, type SyncScheduler } from '../data/sync/scheduler'
import { useLiveQuery } from '../data/useLiveQuery'
import type { GuardState } from './guards'

let auth: Auth | null = null
let sync: SyncScheduler | null = null
let pushSoon: ReturnType<typeof setTimeout> | undefined

/** Depois de gravar, envia em seguida (agrupa as gravações de um mesmo toque). */
const LOCAL_WRITE_DELAY_MS = 800

export function getAuth(): Auth {
  auth ??= createAuth(supabase().auth)
  return auth
}

/** Liga o login e, com conta aberta, a sincronização. Chamado uma vez no main. */
export async function startApp(): Promise<void> {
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
          if (!db || !navigator.onLine) throw new Error('offline')
          await pushOutbox(db, client)
          await pullChanges(db, client)
        },
      })
      sync.start()
    }
  })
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
    return { hasFicha, inProgress }
  }, [s.userId])
  const data = live.status === 'ok' ? live.data : null
  return { status: s.status, hasFicha: data?.hasFicha ?? null, inProgress: data?.inProgress ?? null }
}
