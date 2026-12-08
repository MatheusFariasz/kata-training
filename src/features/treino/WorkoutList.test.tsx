import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { currentSession } from '../../data/repos/sessions'
import { logSet } from '../../data/repos/setLogs'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
import { renderWorkout, seedWorkout } from './testkit'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

describe('lista do treino', () => {
  it('título, nome, contador e a meta de todas as séries', async () => {
    await seedWorkout(db)
    renderWorkout(db, '/treino')
    expect(await screen.findByRole('heading', { name: 'Treino A' })).toBeInTheDocument()
    expect(screen.getByText('Peito e tríceps')).toBeInTheDocument()
    expect(screen.getByLabelText('0 de 2 exercícios completos')).toHaveTextContent('0/2')
    const supino = screen.getByRole('button', { name: /Supino reto/ })
    expect(supino).toHaveTextContent('meta: 60×9 · 60×9 · 60×9 · 60×9')
    expect(within(supino).getByLabelText('0 de 4 séries')).toHaveTextContent('0/4')
    expect(screen.getByRole('button', { name: /Tríceps corda/ })).toHaveTextContent('meta: primeira vez')
  })

  it('feitas/total, contador e barra acompanham as séries', async () => {
    const { supino, triceps, session } = await seedWorkout(db)
    for (let i = 0; i < 4; i++) await logSet(db, session!.id, supino, { w: 60, r: 9 })
    await logSet(db, session!.id, triceps, { w: 20, r: 12 })
    renderWorkout(db, '/treino')
    const sup = await screen.findByRole('button', { name: /Supino reto/ })
    await waitFor(() => expect(within(sup).getByLabelText('4 de 4 séries')).toBeInTheDocument())
    expect(sup).toHaveClass('done')
    expect(screen.getByLabelText('1 de 2 exercícios completos')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Séries feitas' })).toHaveAttribute('aria-valuenow', '5')
  })

  it('tocar no exercício abre a tela dele; sair mantém o treino', async () => {
    const { supino } = await seedWorkout(db)
    const router = renderWorkout(db, '/treino')
    await userEvent.click(await screen.findByRole('button', { name: /Supino reto/ }))
    expect(router.state.location.pathname).toBe(`/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Voltar à lista' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Sair do treino. O progresso fica salvo' }))
    expect(router.state.location.pathname).toBe('/')
    expect((await currentSession(db))?.status).toBe('in_progress')
  })

  it('"Finalizar treino" com tudo feito vai direto para o resumo', async () => {
    const { supino, triceps, session } = await seedWorkout(db)
    for (let i = 0; i < 4; i++) await logSet(db, session!.id, supino, { w: 60, r: 9 })
    for (let i = 0; i < 3; i++) await logSet(db, session!.id, triceps, { w: 20, r: 12 })
    const router = renderWorkout(db, '/treino')
    await screen.findByLabelText('2 de 2 exercícios completos')
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar treino' }))
    expect(router.state.location.pathname).toBe('/treino/resumo')
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    await seedWorkout(db)
    const where = vi.spyOn(db.sessions, 'where').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderWorkout(db, '/treino')
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    where.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'Treino A' })).toBeInTheDocument()
  })

  it('falha ao salvar uma série mostra "Não foi possível salvar." e mantém o ajuste', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Mais 1 repetição' }))
    failNextPut(db, 'setLogs')
    await userEvent.click(screen.getByRole('button', { name: 'Feito' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    expect(screen.getByRole('button', { name: /Digitar reps: 10/ })).toBeInTheDocument()
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Série 1 registrada: 60×10')).toBeInTheDocument()
  })
})

describe('aberto pelo aviso do descanso', () => {
  it('volta ao último exercício aberto; sem o aviso, mostra a lista', async () => {
    const { triceps } = await seedWorkout(db)
    const router = renderWorkout(db, `/treino/${triceps.id}`)
    expect(await screen.findByRole('heading', { name: 'Tríceps corda' })).toBeInTheDocument()
    await act(() => router.navigate('/treino'))
    expect(await screen.findByRole('heading', { name: 'Treino A' })).toBeInTheDocument()
    await act(() => router.navigate('/treino?from=aviso'))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/treino/${triceps.id}`))
  })
})
