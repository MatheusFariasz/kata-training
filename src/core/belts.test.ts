import { describe, expect, it } from 'vitest'
import { BELTS, beltOf, sessionPoints } from './belts'

describe('BELTS (ritmo rápido)', () => {
  it('são 7 faixas em ordem, da branca à preta', () => {
    expect(BELTS.map((b) => b.name)).toEqual(['Branca', 'Amarela', 'Laranja', 'Verde', 'Azul', 'Marrom', 'Preta'])
    expect(BELTS.map((b) => b.points)).toEqual([0, 8, 24, 50, 90, 150, 240])
  })
})

describe('sessionPoints', () => {
  it('treino completo vale 1 e pela metade vale 0,5', () => {
    expect(sessionPoints({ complete: true, streakWeeks: 0 })).toBe(1)
    expect(sessionPoints({ complete: false, streakWeeks: 0 })).toBe(0.5)
  })

  it('com 4 ou mais semanas seguidas vale ×1,5', () => {
    expect(sessionPoints({ complete: true, streakWeeks: 3 })).toBe(1)
    expect(sessionPoints({ complete: true, streakWeeks: 4 })).toBe(1.5)
    expect(sessionPoints({ complete: false, streakWeeks: 6 })).toBe(0.75)
  })
})

describe('beltOf', () => {
  it('começa na branca, sem grau', () => {
    expect(beltOf(0)).toMatchObject({ index: 0, name: 'Branca', grau: 0, toNextGrau: 2 })
  })

  it('cada faixa tem 4 graus: branca vai de 0 a 8, um grau a cada 2 pontos', () => {
    expect(beltOf(2).grau).toBe(1)
    expect(beltOf(7.5).grau).toBe(3)
    expect(beltOf(7.5).toNextGrau).toBe(1) // falta 0,5, arredonda para 1 treino
  })

  it('troca de faixa ao atingir o limite', () => {
    expect(beltOf(8)).toMatchObject({ index: 1, name: 'Amarela', grau: 0 })
    expect(beltOf(240)).toMatchObject({ index: 6, name: 'Preta' })
  })

  it('progresso até o próximo grau vai de 0 a 1', () => {
    expect(beltOf(1).progress).toBeCloseTo(0.5)
    expect(beltOf(24).progress).toBe(0)
  })

  it('a preta continua dando graus (a cada 30 pontos) e para no 4º', () => {
    expect(beltOf(270).grau).toBe(1)
    expect(beltOf(1000).grau).toBe(4)
    expect(beltOf(1000).next).toBeNull()
  })

  it('pontos negativos são tratados como zero', () => {
    expect(beltOf(-5).index).toBe(0)
  })
})
