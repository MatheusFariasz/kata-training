import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { logSet, sessionLogs } from '../../data/repos/setLogs'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { renderWorkout, seedWorkout } from './testkit'
import { workout } from './workoutStore'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  workout.reset()
  await resetTestDb()
})

const openMenu = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Mais opções' }))
  return screen.getByRole('dialog', { name: 'Supino reto' })
}

describe('menu ⋯', () => {
  it('tabela de séries com última, meta, hoje e média; tocar numa feita corrige', async () => {
    const { supino, session } = await seedWorkout(db)
    await logSet(db, session!.id, supino, { w: 60, r: 9 })
    renderWorkout(db, `/treino/${supino.id}`)
    await screen.findByText('Série 2 de 4')
    await userEvent.click(within(await openMenu()).getByRole('button', { name: /Ver tabela de séries/ }))
    const table = within(screen.getByRole('dialog', { name: 'Supino reto' })).getByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('160×860×960×9')
    expect(rows[2]).toHaveTextContent('260×860×9agora')
    expect(rows.at(-1)).toHaveTextContent('Média60×860×960×9')
    await userEvent.click(within(table).getByRole('button', { name: 'Corrigir série 1' }))
    expect(screen.getByRole('dialog', { name: 'Corrigir série 1' })).toBeInTheDocument()
  })

  it('observação é salva no exercício da ficha', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(within(await openMenu()).getByRole('button', { name: /Observação Nenhuma/ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Observação' }), 'banco na marca 3')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Ficha: 4 séries · 8 a 12 reps · banco na marca 3')).toBeInTheDocument()
  })

  it('passo da carga troca entre 1, 2, 2,5, 5 e 10 kg', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    const menu = await openMenu()
    await userEvent.click(within(menu).getByRole('button', { name: /Passo da carga 2,5 kg/ }))
    expect(await within(menu).findByRole('button', { name: /Passo da carga 5 kg/ })).toBeInTheDocument()
    await waitFor(async () => expect((await db.fichaExercises.get(supino.id))?.loadStep).toBe(5))
  })

  it('série extra só aparece com as séries acabadas e abre "Série extra 5"', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    expect(within(await openMenu()).queryByRole('button', { name: /Fazer série extra/ })).toBeNull()
    await userEvent.keyboard('{Escape}')
    for (let i = 0; i < 4; i++) await logSet(db, session!.id, supino, { w: 60, r: 9 })
    await screen.findByText('Exercício completo')
    await userEvent.click(within(await openMenu()).getByRole('button', { name: /Fazer série extra/ }))
    expect(await screen.findByText('Série extra 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Feito' })).toBeInTheDocument()
  })

  it('remover a última série é vermelho e pede um segundo toque', async () => {
    const { supino, session } = await seedWorkout(db)
    await logSet(db, session!.id, supino, { w: 60, r: 9 })
    await logSet(db, session!.id, supino, { w: 60, r: 8 })
    renderWorkout(db, `/treino/${supino.id}`)
    await screen.findByText('Série 3 de 4')
    const menu = await openMenu()
    const remove = within(menu).getByRole('button', { name: /Remover a última série/ })
    expect(remove).toHaveClass('red')
    await userEvent.click(remove)
    expect(await sessionLogs(db, session!.id)).toHaveLength(2)
    await userEvent.click(within(menu).getByRole('button', { name: /Toque de novo para remover/ }))
    expect(await screen.findByText('Série removida')).toBeInTheDocument()
    expect((await sessionLogs(db, session!.id)).map((l) => l.reps)).toEqual([9])
  })

  it('pular vai para o próximo exercício com séries abertas', async () => {
    const { supino, triceps } = await seedWorkout(db)
    const router = renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(within(await openMenu()).getByRole('button', { name: /Pular este exercício/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/treino/${triceps.id}`))
  })
})
