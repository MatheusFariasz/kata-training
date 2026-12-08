import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { addTreino } from '../../data/repos/treinos'
import { createFicha } from '../../data/repos/fichas'
import { USER_A } from '../../test/factories'
import { failNextPut, openTestDb, renderFichas, resetTestDb, seedFicha } from './testkit'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

describe('aba Fichas', () => {
  it('mostra o card "Em uso" com desde, treinos e guardadas', async () => {
    await createFicha(db, USER_A, 'Antiga')
    await seedFicha(db)
    renderFichas(db)
    const card = await screen.findByRole('button', { name: /Em uso/ })
    expect(card).toHaveTextContent('Hipertrofia')
    expect(card).toHaveTextContent(/desde \w{3} \d{4} · 3 treinos · 1 guardada/)
    expect(card).toHaveTextContent('Trocar ou criar ›')
  })

  it('grade com letra, nome, número de exercícios e os dois primeiros', async () => {
    await seedFicha(db)
    renderFichas(db)
    const b = await screen.findByRole('button', { name: /^Treino B: Costas e bíceps, 3 exercícios/ })
    expect(within(b).getByRole('img', { name: 'Treino B' })).toHaveTextContent('B')
    expect(b).toHaveTextContent('3 exercícios')
    expect(b).toHaveTextContent('Puxada frente, Remada curvada…')
    expect(screen.getByRole('button', { name: /^Treino A: Peito e tríceps, 2 exercícios/ })).toHaveTextContent('Supino reto, Tríceps corda')
  })

  it('"+ Novo treino" cria a próxima letra e abre a folha de nome e cor', async () => {
    await seedFicha(db)
    const router = renderFichas(db)
    await userEvent.click(await screen.findByRole('button', { name: '+ Novo treino' }))
    const sheet = await screen.findByRole('dialog', { name: 'Novo treino D' })
    expect(within(sheet).getByRole('button', { name: 'Ocre' })).toHaveAttribute('aria-pressed', 'true')
    expect(router.state.location.pathname).toMatch(/^\/fichas\/.+/)
  })

  it('"+ Novo treino" some com 6 treinos', async () => {
    const { ficha } = await seedFicha(db)
    for (let i = 0; i < 3; i++) await addTreino(db, USER_A, ficha.id)
    renderFichas(db)
    await screen.findByRole('button', { name: /Treino F/ })
    expect(screen.queryByRole('button', { name: '+ Novo treino' })).toBeNull()
  })

  it('falha ao salvar mostra "Não foi possível salvar." e tenta de novo', async () => {
    await seedFicha(db)
    renderFichas(db)
    failNextPut(db, 'treinos')
    await userEvent.click(await screen.findByRole('button', { name: '+ Novo treino' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('dialog', { name: 'Novo treino D' })).toBeInTheDocument()
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    await seedFicha(db)
    const filter = vi.spyOn(db.fichas, 'filter').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderFichas(db)
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    filter.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('button', { name: /Em uso/ })).toBeInTheDocument()
  })
})

describe('abrir treino', () => {
  it('tocar num treino abre o detalhe', async () => {
    const { b } = await seedFicha(db)
    const router = renderFichas(db)
    await userEvent.click(await screen.findByRole('button', { name: /Treino B/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/fichas/${b.id}`))
    expect(await screen.findByRole('heading', { name: 'Costas e bíceps' })).toBeInTheDocument()
  })
})
