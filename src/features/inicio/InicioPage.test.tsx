import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import { localDate } from '../../core/ficha'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { addExercise } from '../../data/repos/fichaExercises'
import { createFicha } from '../../data/repos/fichas'
import { currentSession } from '../../data/repos/sessions'
import { addTreino, listTreinos, updateTreino } from '../../data/repos/treinos'
import { makeProfile, makeSession, makeSetLog, USER_A } from '../../test/factories'
import { ToastHost } from '../../ui/Toast'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
import { InicioPage } from './InicioPage'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
  localStorage.setItem('kata-leaf-day', localDate()) // sem a folha atravessando nos testes
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

async function seed({ profile = true, quotes = true } = {}) {
  const f = await createFicha(db, USER_A, 'Hipertrofia')
  const [a] = await listTreinos(db, f.id)
  await updateTreino(db, a.id, { name: 'Peito' })
  const b = await addTreino(db, USER_A, f.id)
  await updateTreino(db, b.id, { name: 'Costas' })
  const c = await addTreino(db, USER_A, f.id)
  await updateTreino(db, c.id, { name: 'Pernas' })
  const supino = await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
  const cruci = await addExercise(db, USER_A, a.id, { ref: 'lib:crucifixo', name: 'Crucifixo' })
  await addExercise(db, USER_A, a.id, { ref: 'lib:triceps-corda', name: 'Tríceps corda' })
  await addExercise(db, USER_A, b.id, { ref: 'lib:remada-curvada', name: 'Remada curvada' })
  await addExercise(db, USER_A, c.id, { ref: 'lib:agachamento', name: 'Agachamento' })
  if (profile) await saveRow(db, 'profiles', makeProfile({ name: 'Ana Souza', quotes, tipsSeen: ['home'] }))
  return { f, a, b, c, supino, cruci }
}

const doneSession = (treinoId: string, day = localDate(), o = {}) =>
  makeSession({ treinoId, localDate: day, startedAt: `${day}T10:00:00.000Z`, finishedAt: `${day}T10:50:00.000Z`, ...o })

function renderHome(inProgress = false) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <InicioPage /> },
      { path: '/treino', element: <h1>Treino</h1> },
      { path: '/fichas/:id', element: <h1>Detalhe</h1> },
    ],
    { initialEntries: ['/'] },
  )
  const ui = (ip: boolean) => (
    <DbContext.Provider value={db}>
      <GuardContext.Provider value={{ status: 'signedIn', hasFicha: true, inProgress: ip }}>
        <RouterProvider router={router} />
      </GuardContext.Provider>
      <ToastHost />
    </DbContext.Provider>
  )
  const r = render(ui(inProgress))
  return { router, setInProgress: (ip: boolean) => r.rerender(ui(ip)) }
}

describe('Início', () => {
  it('saudação com o primeiro nome, "N de M na semana" e a frase do dia', async () => {
    const { b } = await seed()
    await saveRow(db, 'sessions', doneSession(b.id))
    renderHome()
    expect(await screen.findByRole('heading', { level: 1, name: /^(Bom dia|Boa tarde|Boa noite), Ana$/ })).toBeInTheDocument()
    expect(screen.getByText('1 de 3 na semana')).toBeInTheDocument()
    expect(screen.getByText(/frase do dia/)).toBeInTheDocument()
  })

  it('a frase pode ser desligada', async () => {
    await seed({ quotes: false })
    renderHome()
    await screen.findByRole('region', { name: 'Hoje' })
    expect(screen.queryByText(/frase do dia/)).toBeNull()
  })

  it('card Hoje com metas, ↑ quando a carga sobe, "primeira vez" e "N recordes ao alcance hoje"', async () => {
    const { a, supino, cruci } = await seed()
    // Último A: supino 60×12 (topo da faixa: a carga sobe); crucifixo 20×9 (a meta 20×10 passa do recorde)
    const past = doneSession(a.id, '2026-11-01')
    await saveRow(db, 'sessions', past)
    await saveRow(db, 'setLogs', makeSetLog({ sessionId: past.id, fichaExerciseId: supino.id, weightKg: 60, reps: 12 }))
    await saveRow(db, 'setLogs', makeSetLog({ sessionId: past.id, fichaExerciseId: cruci.id, exerciseRef: 'lib:crucifixo', weightKg: 20, reps: 9 }))
    renderHome()
    const hoje = await screen.findByRole('region', { name: 'Hoje' })
    expect(hoje).toHaveTextContent('A · Peito')
    expect(hoje).toHaveTextContent('3 exercícios · cerca de 50 min · último: dom, 1 nov')
    expect(within(hoje).getByText('Supino reto').parentElement).toHaveTextContent('62,5×8 ↑')
    expect(within(hoje).getByText('Crucifixo').parentElement).toHaveTextContent('20×10')
    expect(within(hoje).getByLabelText('Recorde ao alcance')).toBeInTheDocument()
    expect(within(hoje).getByText('Tríceps corda').parentElement).toHaveTextContent('primeira vez')
    expect(hoje).toHaveTextContent('1 recorde ao alcance hoje')
    expect(within(hoje).getByRole('button', { name: 'Começar treino' })).toBeInTheDocument()
  })

  it('fila: B feito, A hoje e C próximo; tocar em C troca o de hoje', async () => {
    const { b } = await seed()
    await saveRow(db, 'sessions', doneSession(b.id))
    renderHome()
    const semana = await screen.findByRole('list', { name: 'Semana' })
    const items = within(semana).getAllByRole('listitem')
    expect(items.map((i) => i.textContent)).toEqual(['Bfeito', 'Ahoje', 'C próximo'])
    expect(screen.getByText('Quer outro treino hoje? Toque nele.')).toBeInTheDocument()
    await userEvent.click(within(semana).getByRole('button', { name: /treinar C hoje/i }))
    expect(await screen.findByText('Hoje: C · Pernas')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('region', { name: 'Hoje' })).toHaveTextContent('C · Pernas'))
  })

  it('Começar treino abre o treino', async () => {
    const { a } = await seed()
    const { router, setInProgress } = renderHome()
    await userEvent.click(await screen.findByRole('button', { name: 'Começar treino' }))
    await waitFor(async () => expect((await currentSession(db))?.treinoId).toBe(a.id))
    setInProgress(true)
    await waitFor(() => expect(router.state.location.pathname).toBe('/treino'))
  })

  it('treino em andamento: "Retomar treino · feitos/total" e a fila não troca', async () => {
    const { a, supino } = await seed()
    const run = makeSession({ treinoId: a.id, status: 'in_progress', finishedAt: null, localDate: localDate() })
    await saveRow(db, 'sessions', run)
    for (let i = 0; i < 3; i++) await saveRow(db, 'setLogs', makeSetLog({ sessionId: run.id, fichaExerciseId: supino.id, position: i }))
    renderHome(true)
    expect(await screen.findByRole('button', { name: 'Retomar treino · 1/3' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /treinar B hoje/i }))
    expect(await screen.findByText('Termine o treino atual antes de trocar')).toBeInTheDocument()
  })

  it('semana completa: "Treinar mesmo assim" começa o próximo da ordem sem contar na fila', async () => {
    const { a, b, c } = await seed()
    await saveRow(db, 'sessions', doneSession(a.id, localDate(), { finishedAt: `${localDate()}T08:00:00.000Z` }))
    await saveRow(db, 'sessions', doneSession(b.id, localDate(), { finishedAt: `${localDate()}T09:00:00.000Z` }))
    await saveRow(db, 'sessions', doneSession(c.id, localDate(), { finishedAt: `${localDate()}T10:00:00.000Z` }))
    renderHome()
    const hoje = await screen.findByRole('region', { name: 'Hoje' })
    expect(hoje).toHaveTextContent('Semana completa')
    expect(hoje).toHaveTextContent('3 de 3 treinos feitos')
    expect(hoje).toHaveTextContent('Descanso também é treino.')
    await userEvent.click(within(hoje).getByRole('button', { name: 'Treinar mesmo assim' }))
    await waitFor(async () => expect(await currentSession(db)).toMatchObject({ treinoId: a.id, countsInQueue: false }))
  })

  it('treino de hoje sem exercícios: "Sem exercícios ainda" com "Ir para Fichas"', async () => {
    const f = await createFicha(db, USER_A, 'Vazia')
    const [a] = await listTreinos(db, f.id)
    const { router } = renderHome()
    const hoje = await screen.findByRole('region', { name: 'Hoje' })
    expect(hoje).toHaveTextContent('Sem exercícios ainda')
    await userEvent.click(within(hoje).getByRole('button', { name: 'Ir para Fichas' }))
    expect(router.state.location.pathname).toBe(`/fichas/${a.id}`)
  })

  it('falha ao salvar a troca mostra "Não foi possível salvar."', async () => {
    await seed()
    renderHome()
    await screen.findByRole('region', { name: 'Hoje' })
    failNextPut(db, 'profiles')
    await userEvent.click(screen.getByRole('button', { name: /treinar B hoje/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar.')
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    await seed()
    const spy = vi.spyOn(db.fichas, 'filter').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderHome()
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    spy.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('region', { name: 'Hoje' })).toBeInTheDocument()
  })
})
