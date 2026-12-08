import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import { localDate } from '../../core/ficha'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { makeSession, makeSetLog } from '../../test/factories'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { HistoricoPage } from './HistoricoPage'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

const sess = (localDate: string, o = {}) =>
  makeSession({ localDate, startedAt: `${localDate}T18:00:00.000Z`, finishedAt: `${localDate}T18:52:00.000Z`, ...o })

async function seed() {
  const a = sess('2026-11-03', { letter: 'A', treinoName: 'Peito e tríceps', color: 'anil' })
  const b = sess('2026-11-10', {
    letter: 'B', treinoName: 'Costas e bíceps', color: 'vermelhao', effort: 4, energy: 'disposto', pain: ['ombro'], note: 'Dormi bem.',
  })
  const c = sess('2026-11-10', {
    letter: 'C', treinoName: 'Pernas', color: 'pinheiro', startedAt: '2026-11-10T21:00:00.000Z', finishedAt: '2026-11-10T21:40:00.000Z',
  })
  const old = sess('2026-10-20', { letter: 'A', treinoName: 'Peito e tríceps' })
  for (const s of [a, b, c, old]) await saveRow(db, 'sessions', s)
  const logs = [
    makeSetLog({ sessionId: a.id, fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 0, weightKg: 60, reps: 10, loggedAt: '2026-11-03T18:05:00Z' }),
    makeSetLog({ sessionId: a.id, fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 1, weightKg: 60, reps: 9, loggedAt: '2026-11-03T18:08:00Z' }),
    makeSetLog({ sessionId: b.id, fichaExerciseId: 'rem', exerciseName: 'Remada curvada', weightKg: 80, reps: 8, recordKind: 'surprise' }),
    makeSetLog({ sessionId: c.id, fichaExerciseId: 'aga', exerciseName: 'Agachamento', weightKg: 100, reps: 5, recordKind: 'planned' }),
  ]
  for (const l of logs) await saveRow(db, 'setLogs', l)
  return { a, b, c }
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/historico', element: <HistoricoPage /> },
      { path: '/historico/:mes', element: <HistoricoPage /> },
    ],
    { initialEntries: [path] },
  )
  render(
    <DbContext.Provider value={db}>
      <RouterProvider router={router} />
    </DbContext.Provider>,
  )
  return router
}

describe('Histórico', () => {
  it('resumo do mês e calendário de segunda a domingo', async () => {
    await seed()
    renderAt('/historico/2026-11')
    expect(await screen.findByText('3 treinos · 2,3 t · 2 recordes')).toBeInTheDocument()
    expect(screen.getByText('novembro 2026')).toBeInTheDocument()
    const cal = screen.getByRole('group', { name: 'Calendário de novembro 2026' })
    expect(within(cal).getByRole('button', { name: '3, treino A' })).toHaveTextContent('A3')
    expect(within(cal).getByRole('button', { name: '10, treino B e C, recorde surpresa' })).toBeInTheDocument()
    expect(within(cal).getByRole('button', { name: '4' })).toBeDisabled()
  })

  it('hoje fica destacado', async () => {
    renderAt('/historico')
    const day = Number(localDate().slice(8, 10))
    expect(await screen.findByRole('button', { name: String(day) })).toHaveAttribute('aria-current', 'date')
  })

  it('card do treino com letra, nome, data, duração, toneladas, séries, esforço, etiquetas e nota', async () => {
    await seed()
    renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: /^10, treino B e C/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Treino B' }))
    const card = screen.getByText('B · Costas e bíceps').closest('.sess') as HTMLElement
    expect(card).toHaveTextContent('ter, 10 nov · 52 min')
    expect(card).toHaveTextContent('0,6 tvolume')
    expect(card).toHaveTextContent('1séries')
    expect(card).toHaveTextContent('4/5pesado')
    expect(within(card).getByText('Chegou disposto')).toBeInTheDocument()
    expect(within(card).getByText('Dor: ombro')).toBeInTheDocument()
    expect(within(card).getByText('Recorde surpresa')).toBeInTheDocument()
    expect(within(card).getByText('Dormi bem.')).toBeInTheDocument()
  })

  it('dois treinos no mesmo dia: alterna entre eles', async () => {
    await seed()
    renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: /^10, treino B e C/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Treino C' }))
    expect(screen.getByText('C · Pernas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Treino C' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Treino B' }))
    expect(screen.getByText('B · Costas e bíceps')).toBeInTheDocument()
  })

  it('"Ver séries de cada exercício" lista as séries feitas', async () => {
    await seed()
    renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: '3, treino A' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver séries de cada exercício ›' }))
    const sheet = screen.getByRole('dialog', { name: 'Treino A · Peito e tríceps' })
    expect(sheet).toHaveTextContent('Supino reto60×10, 60×9')
  })

  it('‹ e › trocam o mês; mês vazio diz "Nenhum treino neste mês."', async () => {
    await seed()
    const router = renderAt('/historico/2026-11')
    await screen.findByText('3 treinos · 2,3 t · 2 recordes')
    await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(router.state.location.pathname).toBe('/historico/2026-12')
    expect(await screen.findByText('Nenhum treino neste mês.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/historico/2026-11'))
    await screen.findByText('3 treinos · 2,3 t · 2 recordes')
    await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/historico/2026-10'))
    await waitFor(() => expect(screen.getByText('1 treino · 0 t · 0 recordes')).toBeInTheDocument())
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    await seed()
    const spy = vi.spyOn(db.sessions, 'where').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderAt('/historico/2026-11')
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    spy.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('3 treinos · 2,3 t · 2 recordes')).toBeInTheDocument()
  })
})
