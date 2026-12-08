import { render, screen } from '@testing-library/react'
import Dexie from 'dexie'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { closeAccountDb, openAccountDb, type KataDb } from '../data/db'
import { USER_A } from '../test/factories'
import { DbContext } from './DbContext'
import { guard, showsTabs, type GuardState } from './guards'
import { GuardContext, routes } from './router'

let db: KataDb
beforeEach(async () => {
  db = await openAccountDb(USER_A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

const signedIn = (over: Partial<GuardState> = {}): GuardState => ({ status: 'signedIn', hasFicha: true, inProgress: false, ...over })

function renderAt(path: string, state: GuardState) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <DbContext.Provider value={db}>
      <GuardContext.Provider value={state}>
        <RouterProvider router={router} />
      </GuardContext.Provider>
    </DbContext.Provider>,
  )
  return router
}

describe('guardas das rotas', () => {
  it('sem sessão → /entrar', () => {
    const r = renderAt('/fichas', { status: 'signedOut', hasFicha: null, inProgress: null })
    expect(r.state.location.pathname).toBe('/entrar')
    expect(screen.getByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument()
  })

  it('com sessão e sem ficha → /primeira-ficha', () => {
    const r = renderAt('/', signedIn({ hasFicha: false }))
    expect(r.state.location.pathname).toBe('/primeira-ficha')
  })

  it('com ficha → Início', async () => {
    const r = renderAt('/entrar', signedIn())
    expect(r.state.location.pathname).toBe('/')
    expect(await screen.findByText(/na semana/)).toBeInTheDocument()
  })

  it('com ficha não volta para a primeira ficha', () => {
    const r = renderAt('/primeira-ficha', signedIn())
    expect(r.state.location.pathname).toBe('/')
  })

  it('treino sem sessão em andamento volta ao Início', () => {
    const r = renderAt('/treino', signedIn({ inProgress: false }))
    expect(r.state.location.pathname).toBe('/')
  })

  it('treino em andamento abre /treino sem as abas', () => {
    const r = renderAt('/treino', signedIn({ inProgress: true }))
    expect(r.state.location.pathname).toBe('/treino')
    expect(screen.queryByRole('navigation', { name: 'Seções' })).toBeNull()
  })

  it('fora do treino mostra as 5 abas com texto', async () => {
    renderAt('/historico', signedIn())
    // Histórico vem num arquivo à parte (T140): a tela aparece quando ele carrega.
    const nav = await screen.findByRole('navigation', { name: 'Seções' })
    expect(nav).toHaveTextContent('InícioFichasProgressoHistóricoPessoal')
    expect(screen.getByRole('link', { name: 'Histórico' })).toHaveAttribute('aria-current', 'page')
  })

  it('carregando mostra a espera, sem redirecionar', () => {
    const r = renderAt('/fichas', { status: 'loading', hasFicha: null, inProgress: null })
    expect(r.state.location.pathname).toBe('/fichas')
    expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument()
  })

  it('link de nova senha abre com sessão de recuperação', () => {
    expect(guard('/nova-senha', signedIn({ hasFicha: false }))).toEqual({ ok: true })
    expect(guard('/nova-senha', { status: 'signedOut', hasFicha: null, inProgress: null })).toEqual({ ok: true })
  })

  it('resumo sem treino em andamento fica para a própria tela decidir (onda ao salvar)', () => {
    expect(guard('/treino/resumo', signedIn({ inProgress: false }))).toEqual({ ok: true })
    expect(guard('/treino/abc', signedIn({ inProgress: false }))).toEqual({ to: '/' })
  })

  it('rota desconhecida vai para o Início', () => {
    const r = renderAt('/nao-existe', signedIn())
    expect(r.state.location.pathname).toBe('/')
  })
})

describe('showsTabs', () => {
  it('some no treino e nas telas de entrada', () => {
    expect(showsTabs('/treino/abc')).toBe(false)
    expect(showsTabs('/entrar')).toBe(false)
    expect(showsTabs('/primeira-ficha/perguntas/1')).toBe(false)
    expect(showsTabs('/historico')).toBe(true)
  })
})
