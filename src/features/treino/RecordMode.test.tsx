import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { sessionLogs } from '../../data/repos/setLogs'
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

// Sem recorde antigo: recorde = 60×8 (1RM 76); a meta da progressão (60×9) passaria.
const seedReach = () => seedWorkout(db, { oldRecord: false })
const kinds = async (sessionId: string) => (await sessionLogs(db, sessionId)).map((l) => [l.weightKg, l.reps, l.recordKind])

describe('modo recorde', () => {
  it('meta que passaria do recorde: sugere igualar a última vez e o botão fica "Recorde ao alcance"', async () => {
    const { supino } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    expect(await screen.findByRole('button', { name: 'Digitar reps: 8' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar kg: 60' })).toBeInTheDocument()
    const prb = screen.getByRole('button', { name: 'Recorde ao alcance' })
    expect(prb).toHaveClass('hot')
    expect(prb).toHaveAttribute('aria-pressed', 'false')
  })

  it('o sol vermelho aparece no canto do exercício na lista', async () => {
    await seedReach()
    renderWorkout(db, '/treino')
    const supino = await screen.findByRole('button', { name: /Supino reto/ })
    expect(within(supino).getByTestId('reach-sun')).toBeInTheDocument()
    expect(supino).toHaveAccessibleDescription('Recorde ao alcance')
    expect(within(screen.getByRole('button', { name: /Tríceps corda/ })).queryByTestId('reach-sun')).toBeNull()
  })

  it('no modo: mostra o recorde como série, a mensagem e "Tentar recorde"', async () => {
    const { supino } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Recorde ao alcance' }))
    expect(screen.getByText('Modo recorde')).toBeInTheDocument()
    expect(screen.getByText('recorde: 60 kg')).toBeInTheDocument()
    expect(screen.getByText('recorde: 8 reps com 60 kg')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar reps: 9' })).toBeInTheDocument()
    expect(screen.getByText('Passa do seu recorde (1RM 76 kg). Pode subir mais se quiser.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar recorde' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair do modo recorde' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('no modo, baixando até não passar: "Assim não passa…" e "Feito (sem recorde)"', async () => {
    const { supino } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Recorde ao alcance' }))
    await userEvent.click(screen.getByRole('button', { name: 'Menos 1 repetição' }))
    expect(screen.getByText('Assim não passa do recorde. Suba a carga ou as reps.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Feito (sem recorde)' })).toBeInTheDocument()
  })

  it('recorde programado: grava "planned", sol vermelho e "Recorde!"', async () => {
    const { supino, session } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Recorde ao alcance' }))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar recorde' }))
    expect(await screen.findByText('Recorde! 1RM est. 78 kg')).toBeInTheDocument()
    expect(screen.getByTestId('sunrise-red')).toBeInTheDocument()
    expect(await kinds(session!.id)).toEqual([[60, 9, 'planned']])
  })

  it('fora do modo, passando do recorde: sol dourado e aviso de surpresa; ao registrar, "surprise"', async () => {
    const { supino, session } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Mais 1 repetição' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mais 1 repetição' }))
    expect(screen.getByTestId('surprise-sun')).toBeInTheDocument()
    expect(screen.getByText('60×10 passa do seu recorde. Se fizer, conta como recorde surpresa.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Feito' }))
    expect(await screen.findByText('Recorde surpresa! 1RM est. 80 kg')).toBeInTheDocument()
    expect(screen.getByTestId('sunrise-gold')).toBeInTheDocument()
    expect(await kinds(session!.id)).toEqual([[60, 10, 'surprise']])
  })

  it('o botão não aparece sem recorde (primeira vez) nem no aquecimento', async () => {
    const { triceps, supino } = await seedReach()
    const router = renderWorkout(db, `/treino/${triceps.id}`)
    await screen.findByText('primeira vez: ajuste a carga')
    expect(screen.queryByRole('button', { name: /Modo recorde|Recorde ao alcance/ })).toBeNull()

    await router.navigate(`/treino/${supino.id}`)
    await screen.findByText('Série 1 de 4')
    expect(screen.getByRole('button', { name: 'Recorde ao alcance' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Aquec.' }))
    expect(screen.queryByRole('button', { name: /Modo recorde|Recorde ao alcance/ })).toBeNull()
  })

  it('depois de registrar, o modo recorde desliga', async () => {
    const { supino } = await seedReach()
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Recorde ao alcance' }))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar recorde' }))
    await waitFor(() => expect(screen.queryByText('Modo recorde')).toBeNull())
  })
})
