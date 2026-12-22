import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import type { KataDb } from '../../data/db'
import type { Push } from '../../data/push'
import { saveRow } from '../../data/repos/base'
import { makeFichaExercise } from '../../test/factories'
import { ToastHost } from '../../ui/Toast'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { RestAlarm } from './RestAlarm'
import { workout } from './workoutStore'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  act(() => workout.reset())
  await resetTestDb()
})

function fakePush(shouldAsk = false) {
  return {
    shouldAsk: vi.fn(() => shouldAsk),
    decline: vi.fn(),
    enable: vi.fn(async () => true),
    ready: vi.fn(async () => undefined),
    schedule: vi.fn(async () => undefined),
    cancel: vi.fn(async () => undefined),
    status: vi.fn(() => 'on' as const),
    disable: vi.fn(async () => undefined),
    sendTest: vi.fn(async () => 'sent' as const),
  } satisfies Push
}

const renderAlarm = (push: Push | null) =>
  render(
    <DbContext.Provider value={db}>
      <RestAlarm push={push} />
      <ToastHost />
    </DbContext.Provider>,
  )

describe('pedido de permissão', () => {
  it('no primeiro treino explica e pede; "Permitir avisos" pede ao navegador', async () => {
    const push = fakePush(true)
    renderAlarm(push)
    const sheet = screen.getByRole('dialog', { name: 'Avisar quando o descanso acabar?' })
    expect(sheet).toHaveTextContent('Com o celular bloqueado')
    await userEvent.click(screen.getByRole('button', { name: 'Permitir avisos' }))
    expect(push.enable).toHaveBeenCalledWith(db.userId)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('"Agora não" guarda a resposta e fecha', async () => {
    const push = fakePush(true)
    renderAlarm(push)
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(push.decline).toHaveBeenCalled()
    expect(await screen.findByText(/Para ligar depois: Pessoal/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('já respondido: não pergunta e só confere a inscrição', () => {
    const push = fakePush(false)
    renderAlarm(push)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(push.ready).toHaveBeenCalledWith(db.userId)
  })

  it('sem push no aparelho: não mostra nada', () => {
    const { container } = renderAlarm(null)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('descanso', () => {
  it('começar agenda com o fim e o nome do exercício; pular cancela', async () => {
    const fe = makeFichaExercise({ name: 'Supino reto' })
    await saveRow(db, 'fichaExercises', fe)
    const push = fakePush()
    renderAlarm(push)
    act(() => {
      workout.open(fe.id)
      workout.startRest(90, false, Date.parse('2026-12-08T18:00:00Z'))
    })
    expect(push.schedule).toHaveBeenCalledOnce()
    const [fireAt, name] = push.schedule.mock.calls[0] as unknown as [Date, Promise<string>]
    expect(fireAt.toISOString()).toBe('2026-12-08T18:01:30.000Z')
    expect(await name).toBe('Supino reto')
    act(() => workout.stopRest())
    expect(push.cancel).toHaveBeenCalledOnce()
  })

  it('com o app em segundo plano, o fim do descanso não cancela o aviso', () => {
    const push = fakePush()
    renderAlarm(push)
    act(() => workout.startRest(90, false))
    const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    act(() => workout.stopRest())
    expect(push.cancel).not.toHaveBeenCalled()
    vis.mockRestore()
  })
})
