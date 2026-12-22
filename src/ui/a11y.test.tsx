// Leitor de tela (Feature 2, US5): foco nas folhas, anúncios e título de cada tela.
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TuneRow } from '../features/treino/TuneRow'
import { LiveRegion, resetAnnouncer } from './announce'
import { Sheet } from './Sheet'
import { toast, ToastHost } from './Toast'

afterEach(() => {
  act(() => {
    toast.clear()
    resetAnnouncer()
  })
  vi.useRealTimers()
})

function Page({ removeOpener = false }) {
  const [open, setOpen] = useState<null | 'a' | 'b'>(null)
  return (
    <main>
      <h1>Tela</h1>
      {!(removeOpener && open) && <button onClick={() => setOpen('a')}>Abrir</button>}
      {open === 'a' && (
        <Sheet open title="Primeira" onClose={() => setOpen(null)}>
          <button onClick={() => setOpen('b')}>Outra folha</button>
          <button>Último</button>
        </Sheet>
      )}
      {open === 'b' && (
        <Sheet open title="Segunda" onClose={() => setOpen(null)}>
          <input aria-label="Nome" autoFocus />
        </Sheet>
      )}
    </main>
  )
}

describe('foco nas folhas (FR-023)', () => {
  it('vai para a folha, fica preso nela e volta para quem abriu', async () => {
    render(<Page />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog', { name: 'Primeira' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Outra folha' })).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Outra folha' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Último' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })

  it('de uma folha para outra: respeita o campo com foco e volta para o primeiro botão', async () => {
    render(<Page />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Outra folha' }))
    expect(screen.getByLabelText('Nome')).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })

  it('quem abriu sumiu: o foco vai para o título da tela', async () => {
    function Gone() {
      const [open, setOpen] = useState(false)
      const [gone, setGone] = useState(false)
      return (
        <main>
          <h1>Tela</h1>
          {!gone && <button onClick={() => setOpen(true)}>Abrir</button>}
          <Sheet open={open} title="Folha" onClose={() => (setGone(true), setOpen(false))}>
            x
          </Sheet>
        </main>
      )
    }
    render(<Gone />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('heading', { name: 'Tela' })).toHaveFocus()
  })
})

describe('anúncios', () => {
  it('aviso rápido é anunciado, com a ação, sem tirar o foco (FR-024)', () => {
    render(
      <>
        <button>Feito</button>
        <LiveRegion />
        <ToastHost />
      </>,
    )
    screen.getByRole('button', { name: 'Feito' }).focus()
    act(() => toast.show({ text: 'Série 1 registrada', action: { label: 'Desfazer', onClick: () => undefined } }))
    expect(screen.getByTestId('live')).toHaveTextContent('Série 1 registrada. Desfazer disponível.')
    expect(screen.getByRole('button', { name: 'Feito' })).toHaveFocus()
  })

  it('com folha aberta, o anúncio sai de dentro dela', () => {
    render(
      <>
        <LiveRegion />
        <Sheet open title="Folha" onClose={() => undefined}>
          x
        </Sheet>
        <ToastHost />
      </>,
    )
    act(() => toast.show({ text: 'Oi' }))
    expect(screen.getAllByTestId('live').map((e) => e.textContent)).toEqual(['', 'Oi'])
  })
})

describe('− e + (FR-022)', () => {
  function Tune() {
    const [v, setV] = useState(60)
    return (
      <>
        <LiveRegion />
        <TuneRow kind="w" value={String(v)} unit="kg" what="1 kg" onStep={(d) => setV((x) => x + d)} onEdit={() => undefined} />
        <button onClick={() => setV(10)}>Outra série</button>
      </>
    )
  }

  it('um toque anuncia o valor novo; mudança que não veio do botão não é anunciada', async () => {
    render(<Tune />)
    await userEvent.click(screen.getByRole('button', { name: 'Mais 1 kg' }))
    expect(screen.getByTestId('live')).toHaveTextContent('61 kg')
    await userEvent.click(screen.getByRole('button', { name: 'Outra série' }))
    expect(screen.getByTestId('live')).toHaveTextContent('61 kg')
  })

  it('segurando, anuncia só o valor final', () => {
    vi.useFakeTimers()
    render(<Tune />)
    const b = screen.getByRole('button', { name: 'Mais 1 kg' })
    fireEvent.pointerDown(b)
    act(() => vi.advanceTimersByTime(800))
    expect(screen.getByTestId('live')).toHaveTextContent('')
    const shown = screen.getByRole('button', { name: /^Digitar/ }).textContent!
    fireEvent.pointerUp(b)
    fireEvent.click(b)
    expect(screen.getByTestId('live').textContent!.trim()).toBe(shown.trim())
  })
})
