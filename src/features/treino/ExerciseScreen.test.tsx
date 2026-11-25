import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { sessionLogs } from '../../data/repos/setLogs'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { renderWorkout, seedWorkout } from './testkit'
import { workout, workoutStore } from './workoutStore'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  workout.reset()
  await resetTestDb()
})

const done = () => screen.getByRole('button', { name: /^(Feito|Registrar agora|Feito · aquec\.|Próximo exercício ›|Ver lista ›)$/ })
const logsOf = async (sessionId: string) => (await sessionLogs(db, sessionId)).map((l) => [l.weightKg, l.reps, l.isWarmup])

describe('tela do exercício', () => {
  it('"Série 1 de 4", meta pela progressão e a última vez embaixo dos números', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    expect(await screen.findByText('Série 1 de 4')).toBeInTheDocument()
    expect(screen.getByText('Ficha: 4 séries · 8 a 12 reps')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar kg: 60' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar reps: 9' })).toBeInTheDocument()
    const target = screen.getByRole('region', { name: 'Meta da série' })
    expect(target).toHaveTextContent('última vez: 60 kg')
    expect(target).toHaveTextContent('última vez: 8 · faixa 8 a 12')
  })

  it('primeira vez: sem carga e "primeira vez: ajuste a carga"', async () => {
    const { triceps } = await seedWorkout(db)
    renderWorkout(db, `/treino/${triceps.id}`)
    expect(await screen.findByText('primeira vez: ajuste a carga')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar kg: 0' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar reps: 10' })).toBeInTheDocument()
  })

  it('− e + mudam a carga em um passo e as reps em 1', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Mais 2,5 kg' }))
    await userEvent.click(screen.getByRole('button', { name: 'Menos 1 repetição' }))
    expect(screen.getByRole('button', { name: 'Digitar kg: 62,5' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar reps: 8' })).toBeInTheDocument()
  })

  it('Feito registra com um toque, avisa com Desfazer e começa o descanso de 1:30', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Feito' }))
    const toastEl = await screen.findByRole('status')
    expect(toastEl).toHaveTextContent('Série 1 registrada: 60×9')
    expect(within(toastEl).getByRole('button', { name: 'Desfazer' })).toBeInTheDocument()
    expect(await logsOf(session!.id)).toEqual([[60, 9, false]])
    expect(screen.getByRole('timer')).toHaveAccessibleName(/Descanso: faltam (1:30|1:29)/)
    expect(await screen.findByText('Série 2 de 4')).toBeInTheDocument()
  })

  it('Desfazer remove a série registrada', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Feito' }))
    await userEvent.click(within(await screen.findByRole('status')).getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect(await logsOf(session!.id)).toEqual([]))
    expect(await screen.findByText('Série 1 de 4')).toBeInTheDocument()
  })

  it('Feito no descanso avisa o tempo e vira "Registrar agora"; o segundo toque registra', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Feito' }))
    await screen.findByText('Série 2 de 4')
    await userEvent.click(done())
    expect(await screen.findByRole('status')).toHaveTextContent(/Ainda faltam 1:\d\d de descanso. Toque de novo para registrar./)
    expect(await logsOf(session!.id)).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Registrar agora' }))
    await waitFor(async () => expect(await logsOf(session!.id)).toHaveLength(2))
  })

  it('aquecimento: metade da carga e 10 reps, não conta como série, descanso de 0:45', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Aquec.' }))
    expect(screen.getByText('Aquecimento · não conta como série')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar kg: 30' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar reps: 10' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Feito · aquec.' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Aquecimento registrado')
    expect(await logsOf(session!.id)).toEqual([[30, 10, true]])
    expect(screen.getByText('Série 1 de 4')).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveAccessibleName(/0:4[45]/)
  })

  it('"2✓" abre "Corrigir série 2"; "Remover esta série" é vermelho e pede segundo toque', async () => {
    const { supino, session } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Feito' }))
    await screen.findByText('Série 2 de 4', {}, { timeout: 3000 })
    act(() => workout.stopRest())
    await userEvent.click(await screen.findByRole('button', { name: 'Feito' }))
    await screen.findByText('Série 3 de 4', {}, { timeout: 3000 })
    await userEvent.click(await screen.findByRole('button', { name: 'Série 2: 60×9. Toque para corrigir' }))
    const sheet = screen.getByRole('dialog', { name: 'Corrigir série 2' })
    await userEvent.click(within(sheet).getByRole('button', { name: 'Mais repetições' }))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => expect((await logsOf(session!.id))[1]).toEqual([60, 10, false]))

    await userEvent.click(await screen.findByRole('button', { name: 'Série 2: 60×10. Toque para corrigir' }))
    const remove = within(screen.getByRole('dialog', { name: 'Corrigir série 2' })).getByRole('button', { name: 'Remover esta série' })
    expect(remove).toHaveClass('danger')
    await userEvent.click(remove)
    expect(await logsOf(session!.id)).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Toque de novo para remover' }))
    await waitFor(async () => expect(await logsOf(session!.id)).toHaveLength(1))
  })

  it('avisa quando a carga digitada passa 25% da maior carga da última vez', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Digitar kg: 60' }))
    const sheet = screen.getByRole('dialog', { name: 'Corrigir a meta' })
    const kg = within(sheet).getByRole('textbox', { name: 'Carga em kg' })
    await userEvent.clear(kg)
    await userEvent.type(kg, '80')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    expect(within(sheet).getByRole('alert')).toHaveTextContent('mais de 25% acima da sua maior carga da última vez (60 kg)')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar mesmo assim' }))
    expect(screen.getByRole('button', { name: 'Digitar kg: 80' })).toBeInTheDocument()
  })

  it('exercício completo mostra "Exercício completo" e "Próximo exercício ›"', async () => {
    const { supino, triceps } = await seedWorkout(db)
    const router = renderWorkout(db, `/treino/${supino.id}`)
    for (let i = 1; i <= 4; i++) {
      await screen.findByText(`Série ${i} de 4`, {}, { timeout: 3000 })
      act(() => workout.stopRest())
      await userEvent.click(screen.getByRole('button', { name: 'Feito' }))
    }
    expect(await screen.findByText('Exercício completo')).toBeInTheDocument()
    expect(workoutStore.getState().rest).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Próximo exercício ›' }))
    expect(router.state.location.pathname).toBe(`/treino/${triceps.id}`)
  })

  it('o fim do descanso avisa "Descanso acabou"', async () => {
    const { supino } = await seedWorkout(db)
    renderWorkout(db, `/treino/${supino.id}`)
    await screen.findByText('Série 1 de 4')
    // relógio falso trava o banco de teste; um descanso curto de verdade cobre o mesmo caminho
    act(() => workout.startRest(0.05, false))
    expect(await screen.findByText('Descanso acabou')).toBeInTheDocument()
    expect(screen.queryByRole('timer')).toBeNull()
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    const { supino } = await seedWorkout(db)
    const where = vi.spyOn(db.sessions, 'where').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderWorkout(db, `/treino/${supino.id}`)
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    where.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Série 1 de 4')).toBeInTheDocument()
  })
})
