import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { currentSession } from '../../data/repos/sessions'
import { logSet } from '../../data/repos/setLogs'
import { failNextPut, openTestDb, resetTestDb } from '../fichas/testkit'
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

describe('finalizar', () => {
  it('sem nenhuma série avisa "Registre ao menos uma série para finalizar"', async () => {
    await seedWorkout(db)
    const router = renderWorkout(db, '/treino')
    await userEvent.click(await screen.findByRole('button', { name: 'Finalizar treino' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Registre ao menos uma série para finalizar')
    expect(router.state.location.pathname).toBe('/treino')
  })

  it('com séries abertas lista os exercícios e confirma', async () => {
    const { supino, session } = await seedWorkout(db)
    await logSet(db, session!.id, supino, { w: 60, r: 9 })
    const router = renderWorkout(db, '/treino')
    await screen.findByLabelText('1 de 4 séries')
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar treino' }))
    const sheet = screen.getByRole('dialog', { name: 'Faltam séries' })
    expect(sheet).toHaveTextContent('Supino reto, Tríceps corda ainda têm séries abertas.')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Voltar ao treino' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar treino' }))
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar mesmo assim' }))
    expect(router.state.location.pathname).toBe('/treino/resumo')
  })
})

describe('resumo', () => {
  it('volume, variação contra o último A, recordes e "pulado"', async () => {
    const { supino, session } = await seedWorkout(db, { oldRecord: false })
    await logSet(db, session!.id, supino, { w: 60, r: 10, recordKind: 'surprise' })
    await logSet(db, session!.id, supino, { w: 60, r: 8 })
    renderWorkout(db, '/treino/resumo')
    expect(await screen.findByRole('heading', { name: 'Treino concluído' })).toBeInTheDocument()
    expect(screen.getByText('Treino A · Peito e tríceps')).toBeInTheDocument()
    expect(screen.getByText('1.080 kg')).toBeInTheDocument()
    // último A: 4 × 60×8 = 1920 kg → (1080 − 1920) / 1920 = −43,8%
    expect(screen.getByText(/vs\. último A/)).toHaveTextContent('−43,8% vs. último A')
    expect(screen.getByText('batidos hoje · 1 surpresa')).toBeInTheDocument()
    const rows = screen.getAllByText(/Supino reto|Tríceps corda/).map((el) => el.parentElement!)
    expect(rows[0]).toHaveTextContent('Supino reto−43,8%')
    expect(rows[1]).toHaveTextContent('Tríceps cordapulado')
  })

  it('sem série nenhuma, o resumo volta para a lista', async () => {
    await seedWorkout(db)
    const router = renderWorkout(db, '/treino/resumo')
    await waitFor(() => expect(router.state.location.pathname).toBe('/treino'))
  })
})

describe('questionário', () => {
  const open = async () => {
    const { supino, session } = await seedWorkout(db)
    await logSet(db, session!.id, supino, { w: 60, r: 9 })
    const router = renderWorkout(db, '/treino/resumo')
    await screen.findByText('Esforço do treino')
    return { router, session: session! }
  }

  it('esforço avança sozinho; dor tem várias escolhas e "Continuar"; nota no fim; salvar fecha o treino', async () => {
    const { router, session } = await open()
    await userEvent.click(screen.getByRole('button', { name: '4 · Pesado' }))
    expect(screen.getByText('Como você chegou?')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Pergunta 2 de 4' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Disposto' }))
    expect(screen.getByText('Sentiu dor ou desconforto?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ombro' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lombar' }))
    expect(screen.getByRole('button', { name: 'Ombro' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Continuar ›' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Quer anotar algo?' }), 'academia cheia')
    await userEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(screen.getByText('Esforço 4/5 · Disposto · Dor: ombro, lombar · com nota')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Concluir treino' }))
    expect(await screen.findByTestId('wave-cover')).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/'), { timeout: 3000 })
    expect(await db.sessions.get(session.id)).toMatchObject({
      status: 'done', effort: 4, energy: 'disposto', pain: ['ombro', 'lombar'], note: 'academia cheia', complete: false,
    })
    expect(await currentSession(db)).toBeUndefined()
    expect(await screen.findByText('Treino salvo no histórico', {}, { timeout: 3000 })).toBeInTheDocument()
  })

  it('"Nenhuma" avança; voltar, pular e refazer', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Pular' }))
    expect(screen.getByText('Como você chegou?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar à pergunta anterior' }))
    expect(screen.getByText('Esforço do treino')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pular' }))
    await userEvent.click(screen.getByRole('button', { name: 'Pular' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nenhuma' }))
    expect(screen.getByText('Quer anotar algo?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pular' }))
    expect(screen.getByText('Sem dor')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refazer' }))
    expect(screen.getByText('Esforço do treino')).toBeInTheDocument()
  })

  it('falha ao salvar mantém as séries e as respostas e mostra "Não foi possível salvar."', async () => {
    const { session } = await open()
    await userEvent.click(screen.getByRole('button', { name: '3 · Puxado' }))
    failNextPut(db, 'sessions')
    await userEvent.click(screen.getByRole('button', { name: 'Concluir treino' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    expect((await db.sessions.get(session.id))?.status).toBe('in_progress')
    expect(screen.getByText('Como você chegou?')).toBeInTheDocument()
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(async () => expect((await db.sessions.get(session.id))?.status).toBe('done'))
    expect((await db.sessions.get(session.id))?.effort).toBe(3)
  })
})

describe('faixa ao salvar', () => {
  it('treino que leva a um novo grau mostra "Novo grau na faixa branca"', async () => {
    // Um treino antigo completo (1 ponto); este, completo, soma 1 e chega ao 1º grau (2 pontos)
    const { supino, triceps, session } = await seedWorkout(db, { oldRecord: false })
    for (let i = 0; i < 4; i++) await logSet(db, session!.id, supino, { w: 60, r: 9 })
    for (let i = 0; i < 3; i++) await logSet(db, session!.id, triceps, { w: 20, r: 12 })
    renderWorkout(db, '/treino/resumo')
    await userEvent.click(await screen.findByRole('button', { name: 'Concluir treino' }))
    expect(await screen.findByText('Novo grau na faixa branca', {}, { timeout: 3000 })).toBeInTheDocument()
  })
})

