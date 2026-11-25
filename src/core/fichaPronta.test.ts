import { describe, expect, it } from 'vitest'
import { findByRef } from './library'
import { fichaPronta } from './fichaPronta'

describe('ficha pronta (US5, cenário 4)', () => {
  it('3 dias, Hipertrofia, Começando: A, B e C com 3 exercícios, 3 × 8–12', () => {
    const f = fichaPronta({ dias: 3, objetivo: 'Hipertrofia', experiencia: 'Começando agora' })
    expect(f.name).toBe('Hipertrofia')
    expect(f.treinos.map((t) => t.name)).toEqual(['Peito, ombro e tríceps', 'Costas e bíceps', 'Pernas'])
    for (const t of f.treinos) {
      expect(t.exercises).toHaveLength(3)
      for (const e of t.exercises) expect(e).toMatchObject({ sets: 3, repMin: 8, repMax: 12, loadStep: 2.5 })
    }
    expect(f.treinos[0].exercises.map((e) => e.name)).toEqual(['Supino reto', 'Supino inclinado', 'Desenvolvimento'])
  })

  it('divisões por dias: 2 = Superiores/Inferiores; 4 acrescenta Ombros e abdômen; 5 acrescenta Braços', () => {
    expect(fichaPronta({ dias: 2, objetivo: 'Força', experiencia: 'Começando agora' }).treinos.map((t) => t.name)).toEqual(['Superiores', 'Inferiores'])
    expect(fichaPronta({ dias: 4, objetivo: 'Força', experiencia: 'Começando agora' }).treinos.map((t) => t.name)).toEqual([
      'Peito, ombro e tríceps', 'Costas e bíceps', 'Pernas', 'Ombros e abdômen',
    ])
    expect(fichaPronta({ dias: 5, objetivo: 'Força', experiencia: 'Começando agora' }).treinos.at(-1)?.name).toBe('Braços')
  })

  it('séries e faixas por objetivo: Força 5 × 3–5, Resistência 3 × 12–15', () => {
    const forca = fichaPronta({ dias: 2, objetivo: 'Força', experiencia: 'Começando agora' }).treinos[0].exercises[0]
    expect(forca).toMatchObject({ sets: 5, repMin: 3, repMax: 5 })
    const res = fichaPronta({ dias: 2, objetivo: 'Resistência', experiencia: 'Começando agora' }).treinos[0].exercises[0]
    expect(res).toMatchObject({ sets: 3, repMin: 12, repMax: 15 })
  })

  it('exercícios por experiência: 6 meses a 2 anos = 4, mais de 2 anos = 5', () => {
    expect(fichaPronta({ dias: 3, objetivo: 'Hipertrofia', experiencia: 'De 6 meses a 2 anos' }).treinos[1].exercises).toHaveLength(4)
    expect(fichaPronta({ dias: 3, objetivo: 'Hipertrofia', experiencia: 'Mais de 2 anos' }).treinos[2].exercises).toHaveLength(5)
  })

  it('cores na ordem das tags e todos os exercícios vêm da biblioteca', () => {
    const f = fichaPronta({ dias: 5, objetivo: 'Hipertrofia', experiencia: 'Mais de 2 anos' })
    expect(f.treinos.map((t) => t.color)).toEqual(['anil', 'vermelhao', 'pinheiro', 'ocre', 'ameixa'])
    for (const t of f.treinos) for (const e of t.exercises) expect(findByRef(e.ref)?.name).toBe(e.name)
  })
})
