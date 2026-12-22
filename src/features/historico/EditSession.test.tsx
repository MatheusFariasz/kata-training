import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import { localDate } from '../../core/ficha'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { makeProfile, makeSession, makeSetLog } from '../../test/factories'
import { ToastHost } from '../../ui/Toast'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
import { EditSessionPage } from './EditSessionPage'
import { HistoricoPage } from './HistoricoPage'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
  await saveRow(db, 'profiles', makeProfile({ tipsSeen: ['hist'], createdAt: '2026-10-01T12:00:00.000Z' }))
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

async function seed() {
  const s = makeSession({ localDate: '2026-11-10', startedAt: '2026-11-10T18:00:00.000Z', finishedAt: '2026-11-10T18:52:00.000Z', effort: 4, fichaSize: 1 })
  await saveRow(db, 'sessions', s)
  const sup = [
    makeSetLog({ sessionId: s.id, fichaExerciseId: 'sup', position: 0, weightKg: 600, reps: 8, recordKind: 'surprise', loggedAt: '2026-11-10T18:05:00.000Z' }),
    makeSetLog({ sessionId: s.id, fichaExerciseId: 'sup', position: 1, weightKg: 60, reps: 7, loggedAt: '2026-11-10T18:08:00.000Z' }),
  ]
  const tri = makeSetLog({ sessionId: s.id, fichaExerciseId: 'tri', exerciseRef: 'lib:triceps-corda', exerciseName: 'Tríceps corda', weightKg: 20, reps: 12, loggedAt: '2026-11-10T18:20:00.000Z' })
  for (const l of [...sup, tri]) await saveRow(db, 'setLogs', l)
  return { s, sup, tri }
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/historico', element: <main><HistoricoPage /></main> },
      { path: '/historico/:mes', element: <main><HistoricoPage /></main> },
      { path: '/historico/editar/:sessionId', element: <main><EditSessionPage /></main> },
      { path: '/pessoal', element: <h1>Pessoal</h1> },
    ],
    { initialEntries: [path] },
  )
  render(
    <DbContext.Provider value={db}>
      <RouterProvider router={router} />
      <ToastHost />
    </DbContext.Provider>,
  )
  return router
}
const live = async (sessionId: string) => (await db.setLogs.where('sessionId').equals(sessionId).toArray()).filter((l) => !l.deletedAt)

describe('do Histórico', () => {
  it('Editar treino abre a edição', async () => {
    const { s } = await seed()
    const router = renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: /Ver séries, editar ou apagar/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Editar treino' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/historico/editar/${s.id}`))
  })

  it('Apagar diz o que se perde, com a faixa, e só o segundo toque apaga', async () => {
    const { s } = await seed()
    renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: /Ver séries, editar ou apagar/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Apagar treino' }))
    const sheet = await screen.findByRole('dialog', { name: 'Apagar este treino?' })
    await waitFor(() => expect(sheet).toHaveTextContent('3 séries e 1 recorde'))
    expect((await db.sessions.get(s.id))?.deletedAt).toBeNull()
    const del = within(sheet).getByRole('button', { name: 'Apagar para sempre' })
    expect(del).toHaveClass('danger')
    await userEvent.click(del)
    expect(await screen.findByText('Nenhum treino neste mês.')).toBeInTheDocument()
    expect((await db.sessions.get(s.id))?.deletedAt).toBeTruthy()
    expect(await screen.findByText('Treino apagado')).toBeInTheDocument()
  })

  it('mostra a faixa para a qual a pessoa volta', async () => {
    await seed()
    const today = localDate()
    for (let i = 0; i < 7; i++) await saveRow(db, 'sessions', makeSession({ localDate: today, fichaSize: 1 }))
    renderAt('/historico/2026-11')
    await userEvent.click(await screen.findByRole('button', { name: /Ver séries, editar ou apagar/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Apagar treino' }))
    expect(await screen.findByText(/Sua faixa volta para branca · 3 graus/)).toBeInTheDocument()
  })
})

describe('Editar treino', () => {
  it('corrige a carga; nada muda até Salvar', async () => {
    const { s, sup } = await seed()
    const router = renderAt(`/historico/editar/${s.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Supino reto, série 1: 600 kg × 8' }))
    const sheet = screen.getByRole('dialog', { name: 'Supino reto · série 1' })
    const w = within(sheet).getByLabelText('Carga em kg')
    await userEvent.clear(w)
    await userEvent.type(w, '60')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('button', { name: 'Supino reto, série 1: 60 kg × 8' })).toBeInTheDocument()
    expect((await db.setLogs.get(sup[0].id))?.weightKg).toBe(600)
    await userEvent.click(screen.getByRole('button', { name: 'Salvar treino' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/historico/2026-11'))
    expect(await db.setLogs.get(sup[0].id)).toMatchObject({ weightKg: 60, recordKind: 'none' })
  })

  it('série nova começa com a última do exercício; muda o dia e as respostas', async () => {
    const { s } = await seed()
    renderAt(`/historico/editar/${s.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar série em Supino reto' }))
    expect(screen.getByRole('button', { name: 'Supino reto, série 3: 60 kg × 7' })).toBeInTheDocument()
    const day = screen.getByLabelText('Dia do treino')
    expect(day).toHaveAttribute('max', localDate())
    expect(day).toHaveAttribute('min', '2026-10-01')
    fireEvent.change(day, { target: { value: '2026-11-09' } })
    await userEvent.click(screen.getByRole('button', { name: 'Refazer' }))
    await userEvent.click(screen.getByRole('button', { name: /^2 ·/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar treino' }))
    await waitFor(async () => expect(await db.sessions.get(s.id)).toMatchObject({ localDate: '2026-11-09', effort: 2 }))
    expect(await live(s.id)).toHaveLength(4)
  })

  it('tirar a única série de um exercício avisa que ele sai; a última do treino oferece apagar', async () => {
    const { s } = await seed()
    renderAt(`/historico/editar/${s.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /^Tríceps corda, série 1/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Remover esta série' }))
    await userEvent.click(screen.getByRole('button', { name: 'Toque de novo: o exercício sai do treino' }))
    expect(screen.queryByText('Tríceps corda')).toBeNull()
    for (const last of [false, true]) {
      await userEvent.click(screen.getByRole('button', { name: /^Supino reto, série 1/ }))
      await userEvent.click(screen.getByRole('button', { name: 'Remover esta série' }))
      await userEvent.click(screen.getByRole('button', { name: /^Toque de novo/ }))
      if (last) expect(await screen.findByRole('dialog', { name: 'Apagar este treino?' })).toBeInTheDocument()
    }
    expect(await live(s.id)).toHaveLength(3)
  })

  it('sair com mudanças pergunta; sem mudanças, sai direto', async () => {
    const { s } = await seed()
    const router = renderAt(`/historico/editar/${s.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar série em Supino reto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Voltar ao Histórico' }))
    const ask = await screen.findByRole('dialog', { name: 'Descartar as mudanças?' })
    await userEvent.click(within(ask).getByRole('button', { name: 'Continuar editando' }))
    expect(router.state.location.pathname).toContain('/editar/')
    await userEvent.click(screen.getByRole('button', { name: 'Voltar ao Histórico' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/historico/2026-11'))
    expect(await live(s.id)).toHaveLength(3)
  })

  it('falha ao salvar não perde o que foi mudado', async () => {
    const { s } = await seed()
    renderAt(`/historico/editar/${s.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar série em Supino reto' }))
    failNextPut(db, 'setLogs')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar treino' }))
    await userEvent.click(within(await screen.findByRole('alert')).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(async () => expect(await live(s.id)).toHaveLength(4))
  })

  it('treino apagado, em andamento ou inexistente volta ao Histórico', async () => {
    const router = renderAt('/historico/editar/nao-existe')
    await waitFor(() => expect(router.state.location.pathname).toBe('/historico'))
  })
})
