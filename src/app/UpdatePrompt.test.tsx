import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startUpdates, useUpdate, type RegisterSW } from './updateState'
import { UpdatePrompt } from './UpdatePrompt'

afterEach(() => useUpdate.setState({ ready: false, apply: null }))

function setup(path: string) {
  let needRefresh: (() => void) | undefined
  const apply = vi.fn(async () => undefined)
  const register: RegisterSW = (o) => {
    needRefresh = o.onNeedRefresh
    return apply
  }
  startUpdates(register)
  const router = createMemoryRouter([{ path: '*', element: <UpdatePrompt /> }], { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return { router, apply, newVersion: () => act(() => needRefresh?.()) }
}

describe('nova versão', () => {
  it('sem versão nova, nada aparece', () => {
    setup('/')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('com versão nova, avisa e o toque atualiza (recarregando)', async () => {
    const { apply, newVersion } = setup('/')
    newVersion()
    await userEvent.click(screen.getByRole('button', { name: 'Nova versão: toque para atualizar' }))
    expect(apply).toHaveBeenCalledWith(true)
  })

  it('nunca durante um treino; aparece ao sair dele', async () => {
    const { router, newVersion } = setup('/treino/abc')
    newVersion()
    expect(screen.queryByRole('button')).toBeNull()
    await act(() => router.navigate('/'))
    expect(screen.getByRole('button', { name: 'Nova versão: toque para atualizar' })).toBeInTheDocument()
  })
})
