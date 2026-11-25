import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import type { KataDb } from '../../data/db'
import { listExercises } from '../../data/repos/fichaExercises'
import { activeFicha } from '../../data/repos/fichas'
import { listTreinos } from '../../data/repos/treinos'
import { useLiveQuery } from '../../data/useLiveQuery'
import { ToastHost } from '../../ui/Toast'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
import { PerguntasPage } from './PerguntasPage'
import { PrimeiraFichaPage } from './PrimeiraFichaPage'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

/** A guarda real lê hasFicha do banco; aqui o mesmo, de forma simples. */
function LiveGuard({ children }: { children: ReactNode }) {
  const live = useLiveQuery(async () => (await db.fichas.filter((f) => f.isActive && !f.deletedAt).count()) > 0, [])
  const hasFicha = live.status === 'ok' ? live.data : null
  return <GuardContext.Provider value={{ status: 'signedIn', hasFicha, inProgress: false }}>{children}</GuardContext.Provider>
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/primeira-ficha', element: <PrimeiraFichaPage /> },
      { path: '/primeira-ficha/perguntas/:n', element: <PerguntasPage /> },
      { path: '/fichas', element: <h1>Fichas</h1> },
      { path: '/fichas/:treinoId', element: <h1>Detalhe</h1> },
    ],
    { initialEntries: [path] },
  )
  render(
    <DbContext.Provider value={db}>
      <LiveGuard>
        <RouterProvider router={router} />
      </LiveGuard>
      <ToastHost />
    </DbContext.Provider>,
  )
  return router
}

describe('Monte sua ficha', () => {
  it('"Montar do zero" cria a ficha com o treino A vazio e abre o detalhe dele', async () => {
    const router = renderAt('/primeira-ficha')
    await userEvent.click(screen.getByRole('button', { name: /Montar do zero/ }))
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/fichas\/.+/))
    const f = (await activeFicha(db))!
    const [a] = await listTreinos(db, f.id)
    expect(router.state.location.pathname).toBe(`/fichas/${a.id}`)
    expect(a.name).toBe('Treino A')
    expect(await listExercises(db, a.id)).toEqual([])
  })

  it('"Foto da ficha de papel" ainda não está disponível', () => {
    renderAt('/primeira-ficha')
    expect(screen.getByRole('button', { name: /Foto da ficha de papel/ })).toBeDisabled()
  })
})

describe('Ficha pronta: 3 perguntas', () => {
  it('3 dias, Hipertrofia, Começando agora → A, B, C com 3 exercícios, 3 × 8–12', async () => {
    const router = renderAt('/primeira-ficha')
    await userEvent.click(screen.getByRole('button', { name: /Ficha pronta/ }))
    expect(screen.getByRole('heading', { name: 'Quantos dias por semana você treina?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /3 dias/ })).toHaveTextContent('Treinos A, B, C')
    await userEvent.click(screen.getByRole('button', { name: /3 dias/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Hipertrofia' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Começando agora' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/fichas'), { timeout: 3000 })
    expect(await screen.findByText('Ficha pronta criada. Ajuste o que quiser.')).toBeInTheDocument()
    const f = (await activeFicha(db))!
    const ts = await listTreinos(db, f.id)
    expect(ts.map((t) => t.name)).toEqual(['Peito, ombro e tríceps', 'Costas e bíceps', 'Pernas'])
    for (const t of ts) {
      const exs = await listExercises(db, t.id)
      expect(exs).toHaveLength(3)
      for (const e of exs) expect(e).toMatchObject({ sets: 3, repMin: 8, repMax: 12 })
    }
  })

  it('voltar leva à pergunta anterior com a resposta marcada', async () => {
    renderAt('/primeira-ficha')
    await userEvent.click(screen.getByRole('button', { name: /Ficha pronta/ }))
    await userEvent.click(screen.getByRole('button', { name: /4 dias/ }))
    await screen.findByRole('heading', { name: 'Qual é o seu objetivo?' })
    expect(screen.getByText('Pergunta 2 de 3')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('button', { name: /4 dias/ })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('heading', { name: 'Monte sua ficha' })).toBeInTheDocument()
  })

  it('falha ao salvar mostra "Não foi possível salvar." e mantém as respostas', async () => {
    renderAt('/primeira-ficha')
    await userEvent.click(screen.getByRole('button', { name: /Ficha pronta/ }))
    await userEvent.click(screen.getByRole('button', { name: /2 dias/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Força' }))
    failNextPut(db, 'fichas')
    await userEvent.click(await screen.findByRole('button', { name: 'Mais de 2 anos' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    expect(screen.getByRole('button', { name: 'Mais de 2 anos' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(async () => expect((await activeFicha(db))?.name).toBe('Força'))
  })
})
