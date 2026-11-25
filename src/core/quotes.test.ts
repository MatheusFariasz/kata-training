import { describe, expect, it } from 'vitest'
import { QUOTES, quoteOfDay } from './quotes'

describe('frase do dia', () => {
  it('é a mesma o dia todo e troca no dia seguinte', () => {
    const manha = quoteOfDay(new Date(2026, 10, 25, 7))
    const noite = quoteOfDay(new Date(2026, 10, 25, 23, 59))
    const amanha = quoteOfDay(new Date(2026, 10, 26, 7))
    expect(noite).toBe(manha)
    expect(amanha).not.toBe(manha)
  })

  it('passa por todas as frases em sequência', () => {
    const seen = new Set(Array.from({ length: QUOTES.length }, (_, i) => quoteOfDay(new Date(2026, 0, 1 + i))))
    expect(seen.size).toBe(QUOTES.length)
  })
})
