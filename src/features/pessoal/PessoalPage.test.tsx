import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../app/AuthContext'
import { createAuth, type Auth, type AuthClient } from '../../data/auth'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { getProfile } from '../../data/repos/profile'
import { makeProfile, makeSession, USER_A } from '../../test/factories'
import { ToastHost } from '../../ui/Toast'
import { DbContext } from '../../app/DbContext'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
import { PessoalPage } from './PessoalPage'

let db: KataDb
let auth: Auth
let client: AuthClient
let remote: ReturnType<typeof vi.fn<() => Promise<void>>>

beforeEach(async () => {
  db = await openTestDb()
  // Já viu as dicas desta tela, para não cobrir os botões.
  await saveRow(db, 'profiles', makeProfile({ tipsSeen: ['me'] }))
  client = {
    getSession: vi.fn(async () => ({ data: { session: { user: { id: USER_A, email: 'ana@teste.local' } } }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => ({ error: null })),
  } as unknown as AuthClient
  remote = vi.fn(async () => undefined)
  auth = createAuth(client, remote)
  await auth.init()
  db = (await import('../../data/db')).currentDb()!
})
afterEach(async () => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute('data-theme')
  await resetTestDb()
})

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/pessoal', element: <PessoalPage /> },
      { path: '/entrar', element: <h1>Entrar</h1> },
      { path: '/', element: <h1>Início</h1> },
    ],
    { initialEntries: ['/pessoal'] },
  )
  render(
    <AuthContext.Provider value={auth}>
      <DbContext.Provider value={db}>
        <RouterProvider router={router} />
        <ToastHost />
      </DbContext.Provider>
    </AuthContext.Provider>,
  )
  return router
}

async function done(n: number) {
  for (let i = 0; i < n; i++) await saveRow(db, 'sessions', makeSession({ localDate: `2026-11-0${i + 1}`, complete: true }))
}

describe('conta', () => {
  it('mostra inicial, nome, e-mail, faixa e número de treinos', async () => {
    await done(2)
    renderPage()
    const card = (await screen.findByText('Ana')).closest('.acct') as HTMLElement
    expect(within(card).getByText('A')).toBeInTheDocument()
    expect(card).toHaveTextContent('ana@teste.local')
    expect(card).toHaveTextContent('Faixa branca · 2 treinos')
  })

  it('Editar muda nome e peso corporal; e-mail novo pede confirmação', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
    const sheet = screen.getByRole('dialog', { name: 'Editar perfil' })
    await userEvent.clear(within(sheet).getByLabelText('Nome'))
    await userEvent.type(within(sheet).getByLabelText('Nome'), 'Ana Paula')
    await userEvent.type(within(sheet).getByLabelText('Peso corporal em kg'), '72,5')
    await userEvent.clear(within(sheet).getByLabelText('E-mail'))
    await userEvent.type(within(sheet).getByLabelText('E-mail'), 'nova@teste.local')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => expect(await getProfile(db)).toMatchObject({ name: 'Ana Paula', bodyWeightKg: 72.5 }))
    expect(client.updateUser).toHaveBeenCalledWith({ email: 'nova@teste.local' }, expect.anything())
    expect(await screen.findByText(/Enviamos um link para nova@teste.local/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ajustes', () => {
  it('descanso muda de 15 em 15 s e para nos limites', async () => {
    await getProfile(db).then((p) => saveRow(db, 'profiles', { ...p!, restS: 30, restWarmS: 30 }))
    renderPage()
    const mais = await screen.findByRole('button', { name: 'Aumentar Descanso entre séries' })
    const menos = screen.getByRole('button', { name: 'Diminuir Descanso entre séries' })
    await userEvent.click(menos)
    await waitFor(() => expect(menos).toBeDisabled())
    expect(menos.nextElementSibling).toHaveTextContent('0:15')
    await userEvent.click(mais)
    await userEvent.click(mais)
    await waitFor(async () => expect((await getProfile(db))?.restS).toBe(45))

    await userEvent.click(screen.getByRole('button', { name: 'Diminuir Descanso após aquecimento' }))
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir Descanso após aquecimento' }))
    await waitFor(async () => expect((await getProfile(db))?.restWarmS).toBe(0))
    expect(screen.getByRole('button', { name: 'Diminuir Descanso após aquecimento' })).toBeDisabled()
  })

  it('no máximo, + fica desligado (10:00 e 5:00)', async () => {
    await getProfile(db).then((p) => saveRow(db, 'profiles', { ...p!, restS: 600, restWarmS: 300 }))
    renderPage()
    expect(await screen.findByText('10:00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aumentar Descanso entre séries' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Aumentar Descanso após aquecimento' })).toBeDisabled()
  })

  it('vibração e frases ligam e desligam; tema aplica na hora', async () => {
    Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true })
    renderPage()
    for (const name of ['Vibração', 'Frases na tela inicial']) {
      const sw = await screen.findByRole('switch', { name })
      expect(sw).toHaveAttribute('aria-checked', 'true')
      await userEvent.click(sw)
      await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'false'))
    }
    expect(await getProfile(db)).toMatchObject({ vibration: false, quotes: false })

    await userEvent.click(screen.getByRole('button', { name: 'Escuro' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('button', { name: 'Escuro' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(async () => expect((await getProfile(db))?.theme).toBe('dark'))
  })

  it('onde o celular não vibra, o ajuste não aparece (FR-014)', async () => {
    delete (navigator as { vibrate?: unknown }).vibrate
    renderPage()
    await screen.findByText('Tema')
    expect(screen.queryByRole('switch', { name: 'Vibração' })).toBeNull()
  })

  it('sons: abre a folha, muda um grupo e o resumo acompanha', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /^Sons 100%/ }))
    const sheet = screen.getByRole('dialog', { name: 'Sons' })
    await userEvent.click(within(sheet).getByRole('switch', { name: 'Ao registrar série' }))
    await waitFor(async () => expect(await getProfile(db)).toMatchObject({ soundSet: false, soundRest: true, sound: true }))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.getByRole('button', { name: /^Sons 2 de 3 · 100%/ })).toBeInTheDocument()
  })

  it('tamanho do texto aplica na hora e fica na conta', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Muito grande' }))
    expect(document.documentElement).toHaveAttribute('data-text', 'xl')
    await waitFor(async () => expect((await getProfile(db))?.textSize).toBe('xl'))
    document.documentElement.removeAttribute('data-text')
  })

  it('falha ao salvar mostra "Não foi possível salvar. Tentar novamente" sem perder o ajuste', async () => {
    renderPage()
    await screen.findByText('1:30')
    failNextPut(db, 'profiles')
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar Descanso entre séries' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    expect(screen.getByText('1:45')).toBeInTheDocument()
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(async () => expect((await getProfile(db))?.restS).toBe(105))
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    const get = vi.spyOn(db.profiles, 'get').mockRejectedValue(new Error('banco travado'))
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    get.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Ana')).toBeInTheDocument()
  })
})

describe('ações', () => {
  it('rever as dicas: limpa as telas vistas e volta ao Início', async () => {
    const router = renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /Rever as dicas do app/ }))
    await waitFor(async () => expect((await getProfile(db))?.tipsSeen).toEqual([]))
    expect(router.state.location.pathname).toBe('/')
    expect(await screen.findByText('As dicas voltam a aparecer em cada tela')).toBeInTheDocument()
  })

  it('exportar baixa um CSV com os treinos', async () => {
    await done(1)
    const created: Blob[] = []
    URL.createObjectURL = vi.fn((b: Blob) => {
      created.push(b)
      return 'blob:kata'
    }) as typeof URL.createObjectURL
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /Exportar meus dados/ }))
    await waitFor(() => expect(click).toHaveBeenCalled())
    const a = click.mock.contexts[0] as HTMLAnchorElement
    expect(a.download).toMatch(/^kata-treinos-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(created[0].type).toContain('text/csv')
    expect(await created[0].text()).toContain('data;ficha;treino;exercicio')
  })

  it('sair pede confirmação, explica que os dados continuam e volta à entrada', async () => {
    const router = renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /Sair da conta/ }))
    const sheet = screen.getByRole('dialog', { name: 'Sair da conta?' })
    expect(sheet).toHaveTextContent('Seus dados continuam salvos na conta')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Cancelar' }))
    expect(client.signOut).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /Sair da conta/ }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(client.signOut).toHaveBeenCalled()
    expect(auth.store.getState().status).toBe('signedOut')
  })

  it('excluir conta: vermelho, avisa o que apaga e pede "Excluir para sempre"', async () => {
    await done(3)
    const router = renderPage()
    const del = await screen.findByRole('button', { name: 'Excluir conta' })
    expect(del).toHaveClass('red')
    await userEvent.click(del)
    const sheet = screen.getByRole('dialog', { name: 'Excluir sua conta?' })
    expect(sheet).toHaveTextContent('apaga para sempre suas fichas, 3 treinos, recordes e a sua faixa')
    await act(() => userEvent.click(within(sheet).getByRole('button', { name: 'Excluir para sempre' })))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(remote).toHaveBeenCalledOnce()
    expect(auth.store.getState().status).toBe('signedOut')
  })

  it('excluir sem rede: avisa e continua na conta', async () => {
    remote.mockRejectedValueOnce(new Error('Failed to fetch'))
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir para sempre' }))
    expect(await screen.findByText(/Não foi possível excluir a conta/)).toBeInTheDocument()
    expect(auth.store.getState().status).toBe('signedIn')
  })
})
