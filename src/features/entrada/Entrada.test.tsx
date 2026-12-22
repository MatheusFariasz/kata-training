import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dexie from 'dexie'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../app/AuthContext'
import { createAuth, type AuthClient } from '../../data/auth'
import { closeAccountDb } from '../../data/db'
import { toast, ToastHost } from '../../ui/Toast'
import { ContaPage } from './ContaPage'
import { NovaSenhaPage } from './NovaSenhaPage'

const A = '11111111-1111-1111-1111-111111111111'
const session = { user: { id: A, email: 'ana@teste.local' } }

function fakeClient(over: Partial<AuthClient> = {}): AuthClient {
  return {
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signUp: vi.fn(async () => ({ data: { session }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: { session }, error: null })),
    signInWithOAuth: vi.fn(async () => ({ error: null })),
    signInWithIdToken: vi.fn(async () => ({ data: { session: null }, error: null })),
    resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    ...over,
  }
}

const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })

function renderAt(path: string, client: AuthClient) {
  const auth = createAuth(client)
  const router = createMemoryRouter(
    [
      { path: '/entrar', element: <ContaPage /> },
      { path: '/nova-senha', element: <NovaSenhaPage /> },
      { path: '/', element: <h1>Início</h1> },
    ],
    { initialEntries: [path] },
  )
  render(
    <AuthContext.Provider value={auth}>
      <RouterProvider router={router} />
      <ToastHost />
    </AuthContext.Provider>,
  )
  return { auth, router }
}

beforeEach(() => setOnline(true))
afterEach(async () => {
  act(() => toast.clear())
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('criar conta', () => {
  it('valida nome e e-mail', async () => {
    const c = fakeClient()
    renderAt('/entrar', c)
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Preencha nome e um e-mail válido')
    expect(c.signUp).not.toHaveBeenCalled()
  })

  it('senha com menos de 8 caracteres', async () => {
    renderAt('/entrar', fakeClient())
    await userEvent.type(screen.getByRole('textbox', { name: 'Seu nome' }), 'Ana')
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.type(screen.getByLabelText('Senha'), 'curta')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByRole('status')).toHaveTextContent('A senha precisa ter 8 caracteres ou mais')
  })

  it('cria a conta com o nome e entra', async () => {
    const c = fakeClient()
    const { auth } = renderAt('/entrar', c)
    await userEvent.type(screen.getByRole('textbox', { name: 'Seu nome' }), 'Ana Souza')
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(auth.store.getState().status).toBe('signedIn'))
    expect(c.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@teste.local', password: 'segredo123', options: expect.objectContaining({ data: { name: 'Ana Souza' } }) }),
    )
  })

  it('com confirmação de e-mail ligada, pede para confirmar', async () => {
    renderAt('/entrar', fakeClient({ signUp: vi.fn(async () => ({ data: { session: null }, error: null })) }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Seu nome' }), 'Ana')
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByRole('heading', { name: 'Confirme seu e-mail' })).toBeInTheDocument()
  })

  it('Google', async () => {
    const c = fakeClient()
    renderAt('/entrar', c)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar com Google' }))
    expect(c.signInWithOAuth).toHaveBeenCalledWith(expect.objectContaining({ provider: 'google' }))
  })
})

describe('entrar e esqueci a senha', () => {
  it('"Já tem conta? Entrar" entra com e-mail e senha; erro mostra a mensagem', async () => {
    const c = fakeClient({
      signInWithPassword: vi.fn(async () => ({ data: { session: null }, error: { message: 'Invalid login credentials' } })),
    })
    renderAt('/entrar', c)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.type(screen.getByLabelText('Senha'), 'errada123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('status')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('"Esqueci a senha" envia o link e mostra "Confira seu e-mail"', async () => {
    const c = fakeClient()
    renderAt('/entrar', c)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Esqueci a senha' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }))
    expect(await screen.findByRole('heading', { name: 'Confira seu e-mail' })).toBeInTheDocument()
    expect(c.resetPasswordForEmail).toHaveBeenCalledWith('ana@teste.local', expect.objectContaining({ redirectTo: expect.stringContaining('/nova-senha') }))
  })

  it('nova senha: confere tamanho e igualdade, salva e vai ao Início', async () => {
    const c = fakeClient()
    const { router } = renderAt('/nova-senha', c)
    await userEvent.type(screen.getByLabelText('Nova senha'), 'novasenha1')
    await userEvent.type(screen.getByLabelText('Confirme a senha'), 'outrasenha')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    expect(await screen.findByRole('status')).toHaveTextContent('As senhas não são iguais')
    await userEvent.clear(screen.getByLabelText('Confirme a senha'))
    await userEvent.type(screen.getByLabelText('Confirme a senha'), 'novasenha1')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar e entrar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(c.updateUser).toHaveBeenCalledWith({ password: 'novasenha1' })
  })
})

describe('sem internet', () => {
  it('avisa "Sem conexão" e oferece tentar de novo', async () => {
    setOnline(false)
    renderAt('/entrar', fakeClient())
    expect(screen.getByRole('heading', { name: 'Sem conexão' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Ainda sem conexão.')
    setOnline(true)
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(screen.getByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument()
  })

  it('falha de rede ao entrar leva à tela "Sem conexão"', async () => {
    renderAt('/entrar', fakeClient({ signInWithPassword: vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))) }))
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@teste.local')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('heading', { name: 'Sem conexão' })).toBeInTheDocument()
  })
})
