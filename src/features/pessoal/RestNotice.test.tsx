import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import type { KataDb } from '../../data/db'
import type { Push, PushStatus } from '../../data/push'
import { ToastHost } from '../../ui/Toast'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { RestNotice } from './RestNotice'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.unstubAllGlobals()
  await resetTestDb()
})

function setup(initial: PushStatus, after: PushStatus = 'on', test: 'sent' | 'offline' | 'failed' = 'sent') {
  let status = initial
  const push = {
    status: vi.fn(() => status),
    enable: vi.fn(async () => ((status = after), after === 'on')),
    disable: vi.fn(async () => void (status = 'off')),
    sendTest: vi.fn(async () => test),
  }
  const onInstall = vi.fn()
  render(
    <DbContext.Provider value={db}>
      <RestNotice push={push as unknown as Push} onInstall={onInstall} />
      <ToastHost />
    </DbContext.Provider>,
  )
  return { push, onInstall, set: (s: PushStatus) => (status = s) }
}
const sw = () => screen.getByRole('switch', { name: 'Avisar no fim do descanso' })

describe('Avisar no fim do descanso', () => {
  it('desligado: ligar pede ao celular e mostra o botão de teste', async () => {
    const { push } = setup('off')
    expect(sw()).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByRole('button', { name: 'Enviar aviso de teste' })).toBeNull()
    await userEvent.click(sw())
    expect(push.enable).toHaveBeenCalledWith(db.userId)
    await waitFor(() => expect(sw()).toHaveAttribute('aria-checked', 'true'))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar aviso de teste' }))
    expect(await screen.findByText(/Bloqueie o celular/)).toBeInTheDocument()
  })

  it('recusado no pedido do celular: vira "Bloqueado no celular" com o caminho', async () => {
    setup('off', 'blocked')
    await userEvent.click(sw())
    expect(await screen.findByText('Bloqueado no celular')).toBeInTheDocument()
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it('passos do iPhone quando está bloqueado', () => {
    vi.stubGlobal('navigator', { userAgent: 'iPhone', maxTouchPoints: 5 })
    setup('blocked')
    expect(screen.getByText(/Ajustes › Notificações › Kata/)).toBeInTheDocument()
  })

  it('desligar vale na hora', async () => {
    const { push } = setup('on')
    await userEvent.click(sw())
    expect(push.disable).toHaveBeenCalled()
    await waitFor(() => expect(sw()).toHaveAttribute('aria-checked', 'false'))
  })

  it('fora do app instalado leva ao passo a passo', async () => {
    const { onInstall } = setup('install')
    expect(screen.getByText('Precisa instalar o app')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Como instalar' }))
    expect(onInstall).toHaveBeenCalled()
  })

  it('bloqueado nos ajustes do celular: atualiza ao voltar para o app', async () => {
    const { set } = setup('on')
    set('blocked')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(await screen.findByText('Bloqueado no celular')).toBeInTheDocument()
  })

  it.each([['offline', /precisa de internet/], ['failed', /Não foi possível enviar/]] as const)('teste %s não promete o envio', async (r, text) => {
    setup('on', 'on', r)
    await userEvent.click(screen.getByRole('button', { name: 'Enviar aviso de teste' }))
    expect(await screen.findByText(text)).toBeInTheDocument()
  })
})
