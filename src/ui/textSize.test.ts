import { afterEach, describe, expect, it } from 'vitest'
import { savedTextSize, setTextSize } from './textSize'

afterEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-text')
})

describe('tamanho do texto (FR-018)', () => {
  it('aplica na hora e guarda no aparelho, para valer depois de sair', () => {
    setTextSize('xl')
    expect(document.documentElement).toHaveAttribute('data-text', 'xl')
    expect(savedTextSize()).toBe('xl')
    setTextSize('md')
    expect(document.documentElement).not.toHaveAttribute('data-text')
  })
  it('valor estranho no aparelho vira o padrão', () => {
    localStorage.setItem('kata-text', 'gigante')
    expect(savedTextSize()).toBe('md')
  })
})
