// Sessão de login (research R4). As telas ficam na US5; aqui só o estado e as ações.
// Com sessão salva, o app entra mesmo sem rede. Se o token venceu e não há rede, segue offline com a
// última conta que entrou neste aparelho e só pede login de novo quando houver rede.
import { createStore, type StoreApi } from 'zustand/vanilla'
import { closeAccountDb, deleteAccountDb, openAccountDb } from './db'
import { googleAuthUrl } from './googleLogin'

type Err = { message: string } | null
interface SessionLike {
  user: { id: string; email?: string | null }
}

/** O que usamos de `supabase.auth`. */
export interface AuthClient {
  getSession(): Promise<{ data: { session: SessionLike | null }; error: Err }>
  onAuthStateChange(cb: (event: string, session: SessionLike | null) => void): { data: { subscription: { unsubscribe(): void } } }
  signUp(args: { email: string; password: string; options?: { data?: Record<string, unknown>; emailRedirectTo?: string } }): Promise<{ data: { session: SessionLike | null }; error: Err }>
  signInWithPassword(args: { email: string; password: string }): Promise<{ data: { session: SessionLike | null }; error: Err }>
  signInWithOAuth(args: { provider: 'google'; options?: { redirectTo?: string } }): Promise<{ error: Err }>
  signInWithIdToken(args: { provider: 'google'; token: string; nonce: string }): Promise<{ data: { session: SessionLike | null }; error: Err }>
  resetPasswordForEmail(email: string, options?: { redirectTo?: string }): Promise<{ error: Err }>
  updateUser(attrs: { password?: string; email?: string }, options?: { emailRedirectTo?: string }): Promise<{ error: Err }>
  signOut(): Promise<{ error: Err }>
}

export interface AuthState {
  status: 'loading' | 'signedOut' | 'signedIn'
  userId: string | null
  email: string | null
  /** Entrou sem conseguir confirmar a sessão com a nuvem. */
  offline: boolean
}

const LAST_USER = 'kata-last-user'
const readLast = (): string | null => {
  try {
    return localStorage.getItem(LAST_USER)
  } catch {
    return null
  }
}
const writeLast = (id: string | null) => {
  try {
    if (id) localStorage.setItem(LAST_USER, id)
    else localStorage.removeItem(LAST_USER)
  } catch {
    // Sem armazenamento: só perde a entrada offline com token vencido.
  }
}

/** Login com Google recebido pelo próprio app; sem ele, passa pelo endereço do Supabase. */
export interface GoogleLogin {
  clientId: string
  go(url: string): void
}

/**
 * `deleteRemote` chama a função delete-account (contracts/edge-functions.md). Fica fora do AuthClient
 * porque não é do `supabase.auth`.
 */
export function createAuth(
  client: AuthClient,
  deleteRemote: () => Promise<void> = () => Promise.reject(new Error('sem função')),
  google: GoogleLogin | null = null,
) {
  const store: StoreApi<AuthState> = createStore<AuthState>(() => ({ status: 'loading', userId: null, email: null, offline: false }))

  async function enter(userId: string, email: string | null, offline = false) {
    await openAccountDb(userId)
    writeLast(userId)
    store.setState({ status: 'signedIn', userId, email, offline })
  }

  function leave() {
    closeAccountDb()
    store.setState({ status: 'signedOut', userId: null, email: null, offline: false })
  }

  async function init() {
    let s: SessionLike | null = null
    let failed = false
    try {
      const { data, error } = await client.getSession()
      s = data.session
      failed = !!error
    } catch {
      failed = true
    }
    if (s) return enter(s.user.id, s.user.email ?? null)
    const last = readLast()
    if (failed && !navigator.onLine && last) return enter(last, null, true)
    leave()
  }

  function listen() {
    return client.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') leave()
      else if (s && s.user.id !== store.getState().userId) void enter(s.user.id, s.user.email ?? null)
      else if (s && store.getState().offline) store.setState({ offline: false, email: s.user.email ?? null })
    }).data.subscription
  }

  async function signUp(name: string, email: string, password: string): Promise<'signed-in' | 'confirm-email'> {
    const { data, error } = await client.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: `${location.origin}/` },
    })
    if (error) throw error
    if (!data.session) return 'confirm-email'
    await enter(data.session.user.id, data.session.user.email ?? email)
    return 'signed-in'
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await client.signInWithPassword({ email, password })
    if (error) throw error
    if (data.session) await enter(data.session.user.id, data.session.user.email ?? email)
  }

  async function signInWithGoogle() {
    if (google) return google.go(await googleAuthUrl(google.clientId, location.origin))
    const { error } = await client.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/` } })
    if (error) throw error
  }

  /** Volta do Google: troca o comprovante de identidade por uma sessão. */
  async function finishGoogle(idToken: string, nonce: string) {
    const { data, error } = await client.signInWithIdToken({ provider: 'google', token: idToken, nonce })
    if (error) throw error
    if (data.session) await enter(data.session.user.id, data.session.user.email ?? null)
  }

  async function forgotPassword(email: string) {
    const { error } = await client.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nova-senha` })
    if (error) throw error
  }

  async function setNewPassword(password: string) {
    const { error } = await client.updateUser({ password })
    if (error) throw error
  }

  /** Troca o e-mail: o Supabase manda um link de confirmação para o endereço novo. */
  async function changeEmail(email: string) {
    const { error } = await client.updateUser({ email }, { emailRedirectTo: `${location.origin}/pessoal` })
    if (error) throw error
  }

  /** Exclui a conta na nuvem e, só depois que deu certo, apaga o banco deste aparelho e sai. */
  async function deleteAccount() {
    const id = store.getState().userId
    if (!id) return
    await deleteRemote()
    try {
      await client.signOut()
    } catch {
      // O usuário já não existe; a sessão local é apagada assim mesmo.
    }
    writeLast(null)
    leave()
    await deleteAccountDb(id)
  }

  /** Sai mesmo sem rede; os dados ficam no aparelho. */
  async function signOut() {
    try {
      await client.signOut()
    } catch {
      // Sem rede: a sessão local é apagada assim mesmo pelo supabase-js.
    }
    writeLast(null)
    leave()
  }

  return { store, init, listen, signUp, signIn, signInWithGoogle, finishGoogle, forgotPassword, setNewPassword, changeEmail, signOut, deleteAccount }
}

export type Auth = ReturnType<typeof createAuth>
