import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAuth, type AuthClient } from './auth'
import { closeAccountDb, currentDb, knownAccounts } from './db'

const A = '11111111-1111-1111-1111-111111111111'
const session = (id = A) => ({ user: { id, email: 'ana@teste.local' } })

function fakeAuthClient(over: Partial<AuthClient> = {}): AuthClient {
  return {
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signUp: vi.fn(async () => ({ data: { session: session() }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: { session: session() }, error: null })),
    signInWithOAuth: vi.fn(async () => ({ error: null })),
    signInWithIdToken: vi.fn(async () => ({ data: { session: session() }, error: null })),
    resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    ...over,
  }
}

const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })

beforeEach(() => {
  localStorage.clear()
  setOnline(true)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('iniciar a sessão', () => {
  it('sem sessão: fica sem conta (o app leva a /entrar)', async () => {
    const auth = createAuth(fakeAuthClient())
    await auth.init()
    expect(auth.store.getState()).toMatchObject({ status: 'signedOut', userId: null })
    expect(currentDb()).toBeNull()
  })

  it('com sessão salva e sem rede: entra e abre o banco local', async () => {
    setOnline(false)
    const auth = createAuth(fakeAuthClient({ getSession: vi.fn(async () => ({ data: { session: session() }, error: null })) }))
    await auth.init()
    expect(auth.store.getState()).toMatchObject({ status: 'signedIn', userId: A })
    expect(currentDb()?.name).toBe(`kata-${A}`)
  })

  it('token vencido sem rede: segue offline com a última conta', async () => {
    const c = fakeAuthClient()
    await createAuth(c).signIn('ana@teste.local', 'segredo123')
    closeAccountDb()
    setOnline(false)
    const auth = createAuth(
      fakeAuthClient({ getSession: vi.fn(async () => ({ data: { session: null }, error: new Error('Failed to fetch') })) }),
    )
    await auth.init()
    expect(auth.store.getState()).toMatchObject({ status: 'signedIn', userId: A, offline: true })
    expect(currentDb()?.name).toBe(`kata-${A}`)
  })

  it('sem sessão e com rede: não usa a última conta', async () => {
    await createAuth(fakeAuthClient()).signIn('ana@teste.local', 'segredo123')
    closeAccountDb()
    const auth = createAuth(fakeAuthClient())
    await auth.init()
    expect(auth.store.getState().status).toBe('signedOut')
  })
})

describe('ações de conta', () => {
  it('criar conta manda o nome e abre o banco', async () => {
    const c = fakeAuthClient()
    const auth = createAuth(c)
    await auth.signUp('Ana', 'ana@teste.local', 'segredo123')
    expect(c.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@teste.local', password: 'segredo123', options: expect.objectContaining({ data: { name: 'Ana' } }) }),
    )
    expect(auth.store.getState().status).toBe('signedIn')
    expect(currentDb()?.name).toBe(`kata-${A}`)
  })

  it('criar conta sem sessão (confirmar e-mail) avisa para conferir o e-mail', async () => {
    const auth = createAuth(fakeAuthClient({ signUp: vi.fn(async () => ({ data: { session: null }, error: null })) }))
    await expect(auth.signUp('Ana', 'ana@teste.local', 'segredo123')).resolves.toBe('confirm-email')
    expect(auth.store.getState().status).not.toBe('signedIn')
    expect(currentDb()).toBeNull()
  })

  it('erro ao entrar é repassado e não abre banco', async () => {
    const auth = createAuth(
      fakeAuthClient({ signInWithPassword: vi.fn(async () => ({ data: { session: null }, error: new Error('Invalid login credentials') })) }),
    )
    await expect(auth.signIn('ana@teste.local', 'errada')).rejects.toThrow('Invalid login credentials')
    expect(currentDb()).toBeNull()
  })

  it('Google sem ID do cliente passa pelo Supabase e volta para a raiz do app', async () => {
    const c = fakeAuthClient()
    await createAuth(c).signInWithGoogle()
    expect(c.signInWithOAuth).toHaveBeenCalledWith({ provider: 'google', options: { redirectTo: `${location.origin}/` } })
  })

  it('Google com ID do cliente vai direto, sem passar pelo endereço do Supabase', async () => {
    const c = fakeAuthClient()
    const go = vi.fn()
    await createAuth(c, undefined, { clientId: 'cliente-1', go }).signInWithGoogle()
    expect(c.signInWithOAuth).not.toHaveBeenCalled()
    expect(go).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/accounts\.google\.com\/.*client_id=cliente-1/))
  })

  it('volta do Google: troca o comprovante pela sessão e abre o banco', async () => {
    const c = fakeAuthClient()
    const auth = createAuth(c)
    await auth.finishGoogle('comprovante', 'nonce-1')
    expect(c.signInWithIdToken).toHaveBeenCalledWith({ provider: 'google', token: 'comprovante', nonce: 'nonce-1' })
    expect(auth.store.getState()).toMatchObject({ status: 'signedIn', userId: A })
  })

  it('volta do Google recusada pelo Supabase: repassa o erro e não entra', async () => {
    const auth = createAuth(fakeAuthClient({ signInWithIdToken: vi.fn(async () => ({ data: { session: null }, error: new Error('Bad ID token') })) }))
    await expect(auth.finishGoogle('ruim', 'nonce-1')).rejects.toThrow('Bad ID token')
    expect(currentDb()).toBeNull()
  })

  it('esqueci a senha manda o link para /nova-senha', async () => {
    const c = fakeAuthClient()
    await createAuth(c).forgotPassword('ana@teste.local')
    expect(c.resetPasswordForEmail).toHaveBeenCalledWith('ana@teste.local', { redirectTo: `${location.origin}/nova-senha` })
  })

  it('nova senha atualiza o usuário', async () => {
    const c = fakeAuthClient()
    await createAuth(c).setNewPassword('novaSenha123')
    expect(c.updateUser).toHaveBeenCalledWith({ password: 'novaSenha123' })
  })

  it('sair fecha o banco, mantém os dados e esquece a última conta', async () => {
    const c = fakeAuthClient()
    const auth = createAuth(c)
    await auth.signIn('ana@teste.local', 'segredo123')
    await auth.signOut()
    expect(currentDb()).toBeNull()
    expect(await Dexie.exists(`kata-${A}`)).toBe(true)
    expect(auth.store.getState().status).toBe('signedOut')
    setOnline(false)
    const again = createAuth(fakeAuthClient({ getSession: vi.fn(async () => ({ data: { session: null }, error: new Error('Failed to fetch') })) }))
    await again.init()
    expect(again.store.getState().status).toBe('signedOut')
  })

  it('sair sem rede também sai', async () => {
    const auth = createAuth(fakeAuthClient({ signOut: vi.fn(async () => ({ error: new Error('Failed to fetch') })) }))
    await auth.signIn('ana@teste.local', 'segredo123')
    await auth.signOut()
    expect(auth.store.getState().status).toBe('signedOut')
  })

  it('trocar o e-mail pede confirmação no endereço novo', async () => {
    const c = fakeAuthClient()
    await createAuth(c).changeEmail('nova@teste.local')
    expect(c.updateUser).toHaveBeenCalledWith({ email: 'nova@teste.local' }, { emailRedirectTo: `${location.origin}/pessoal` })
  })

  it('excluir a conta: chama a função, sai e apaga o banco deste aparelho', async () => {
    const remote = vi.fn(async () => undefined)
    const auth = createAuth(fakeAuthClient(), remote)
    await auth.signIn('ana@teste.local', 'segredo123')
    await auth.deleteAccount()
    expect(remote).toHaveBeenCalledOnce()
    expect(auth.store.getState().status).toBe('signedOut')
    expect(currentDb()).toBeNull()
    expect(await Dexie.exists(`kata-${A}`)).toBe(false)
    expect(await knownAccounts()).toEqual([])
  })

  it('excluir sem conseguir falar com a nuvem: continua na conta e com os dados', async () => {
    const auth = createAuth(fakeAuthClient(), vi.fn(async () => Promise.reject(new Error('Failed to fetch'))))
    await auth.signIn('ana@teste.local', 'segredo123')
    await expect(auth.deleteAccount()).rejects.toThrow()
    expect(auth.store.getState().status).toBe('signedIn')
    expect(await Dexie.exists(`kata-${A}`)).toBe(true)
  })
})
