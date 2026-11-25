import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setStandalone } from '../test/setup'
import { fakeInstallPrompt, platform, resetInstallState } from './installState'
import { InstallPrompt } from './InstallPrompt'

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1'

const setUA = (ua: string) => Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true })
const ORIGINAL_UA = navigator.userAgent

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <InstallPrompt /> },
      { path: '/fichas', element: <InstallPrompt /> },
      { path: '/treino', element: <InstallPrompt /> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  setStandalone(false)
  resetInstallState()
})
afterEach(() => {
  setStandalone(true)
  setUA(ORIGINAL_UA)
})

describe('aviso de instalar', () => {
  it('aparece no navegador comum com "Instalar" e "Agora não"', () => {
    renderAt('/')
    expect(screen.getByRole('dialog', { name: 'Adicione o Kata à tela inicial' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Instalar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agora não' })).toBeInTheDocument()
  })

  it('não aparece com o app instalado (display-mode: standalone)', () => {
    setStandalone(true)
    renderAt('/')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('não aparece durante o treino', () => {
    renderAt('/treino')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('"Agora não" fecha e não volta sem recarregar a página, nem ao trocar de tela', async () => {
    const router = renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await act(() => router.navigate('/fichas'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a cada carregamento da página aparece de novo', async () => {
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    resetInstallState() // nova abertura do app
    expect(await screen.findByRole('dialog', { name: 'Adicione o Kata à tela inicial' })).toBeInTheDocument()
  })

  it('Android: "Instalar" abre a instalação do navegador', async () => {
    const prompt = vi.fn(async () => undefined)
    fakeInstallPrompt(Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' as const }) }))
    expect(platform()).toBe('android')
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }))
    expect(prompt).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('iPhone no Safari: mostra o passo a passo', async () => {
    setUA(IPHONE_SAFARI)
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }))
    expect(screen.getByText(/No iPhone é assim, pelo Safari/)).toBeInTheDocument()
    expect(screen.getByText('Adicionar à Tela de Início')).toBeInTheDocument()
    expect(screen.queryByText(/Abra o Kata no Safari/)).toBeNull()
  })

  it('iPhone fora do Safari: orienta abrir no Safari', async () => {
    setUA(IPHONE_CHROME)
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }))
    expect(screen.getByText('Usando outro navegador no iPhone? Abra o Kata no Safari para instalar.')).toBeInTheDocument()
  })

  it('outros navegadores: mostra o caminho pelo menu', async () => {
    setUA('Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0')
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }))
    expect(screen.getByText(/Abra o menu do navegador/)).toBeInTheDocument()
  })
})
