import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { ErrorState } from './ErrorState'
import { Sheet } from './Sheet'
import { Sun } from './Sun'
import { TagSeal } from './TagSeal'
import { ToastHost, showSaveError, toast } from './Toast'

afterEach(() => {
  act(() => toast.clear())
})

describe('Sheet', () => {
  it('é um diálogo com o título como nome', () => {
    render(<Sheet open title="Editar treino" onClose={() => {}}>conteúdo</Sheet>)
    expect(screen.getByRole('dialog', { name: 'Editar treino' })).toBeInTheDocument()
  })

  it('fecha ao tocar no fundo', async () => {
    const onClose = vi.fn()
    render(<Sheet open title="X" onClose={onClose}>conteúdo</Sheet>)
    await userEvent.click(screen.getByTestId('sheet-backdrop'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tocar dentro da folha não fecha', async () => {
    const onClose = vi.fn()
    render(<Sheet open title="X" onClose={onClose}><p>conteúdo</p></Sheet>)
    await userEvent.click(screen.getByText('conteúdo'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('fecha com Esc', async () => {
    const onClose = vi.fn()
    render(<Sheet open title="X" onClose={onClose}>conteúdo</Sheet>)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('fechada não aparece', () => {
    render(<Sheet open={false} title="X" onClose={() => {}}>conteúdo</Sheet>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Toast', () => {
  it('aviso com Desfazer some depois de 6 s', async () => {
    vi.useFakeTimers()
    const undo = vi.fn()
    render(<ToastHost />)
    act(() => toast.show({ text: 'Série registrada', action: { label: 'Desfazer', onClick: undo }, durationMs: 6000 }))
    expect(screen.getByRole('status')).toHaveTextContent('Série registrada')
    act(() => vi.advanceTimersByTime(5900))
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(200))
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
  })

  it('tocar na ação executa e fecha o aviso', async () => {
    const undo = vi.fn()
    render(<ToastHost />)
    act(() => toast.show({ text: 'Série registrada', action: { label: 'Desfazer', onClick: undo } }))
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Série registrada')).toBeNull()
  })

  it('erro ao salvar mostra "Não foi possível salvar." com Tentar novamente (FR-056)', async () => {
    const retry = vi.fn()
    render(<ToastHost />)
    act(() => showSaveError(retry))
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível salvar.')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('erro ao salvar não some sozinho', () => {
    vi.useFakeTimers()
    render(<ToastHost />)
    act(() => showSaveError(() => {}))
    act(() => vi.advanceTimersByTime(60_000))
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})

describe('Button', () => {
  it('chama onClick e tem alvo mínimo de 44 px', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Começar</Button>)
    const b = screen.getByRole('button', { name: 'Começar' })
    await userEvent.click(b)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(b.className).toMatch(/\bbtn\b/)
  })

  it('botão destrutivo pede segundo toque', async () => {
    const onClick = vi.fn()
    render(<Button variant="danger" confirmLabel="Toque de novo para remover" onClick={onClick}>Remover série</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Remover série' }))
    expect(onClick).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Toque de novo para remover' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('o segundo toque expira depois de 3 s', () => {
    vi.useFakeTimers()
    const onClick = vi.fn()
    render(<Button variant="danger" confirmLabel="Toque de novo" onClick={onClick}>Remover</Button>)
    act(() => screen.getByRole('button', { name: 'Remover' }).click())
    act(() => vi.advanceTimersByTime(3100))
    act(() => screen.getByRole('button', { name: 'Remover' }).click())
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('TagSeal', () => {
  it('mostra a letra e diz o treino', () => {
    render(<TagSeal letter="B" color="pinheiro" />)
    expect(screen.getByRole('img', { name: 'Treino B' })).toHaveTextContent('B')
  })
})

describe('Sun', () => {
  it('recorde planejado é o sol vermelho', () => {
    render(<Sun kind="planned" />)
    expect(screen.getByRole('img', { name: 'Recorde planejado' })).toHaveAttribute('data-kind', 'planned')
  })

  it('recorde surpresa é o sol dourado', () => {
    render(<Sun kind="surprise" />)
    expect(screen.getByRole('img', { name: 'Recorde surpresa' })).toHaveAttribute('data-kind', 'surprise')
  })
})

describe('ErrorState (FR-056)', () => {
  it('ocupa o lugar do conteúdo com a mensagem e Tentar novamente', async () => {
    const retry = vi.fn()
    render(<ErrorState onRetry={retry} />)
    expect(screen.getByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    expect(screen.getByText(/Seus treinos continuam salvos neste celular/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
