import { describe, expect, it } from 'vitest'
import { BELTS, beltOf, beltTitle, beltUp, rankOf, sessionPoints } from './belts'
import { makeSession } from '../test/factories'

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

  it('a preta continua dando graus (a cada 50 pontos, FR-048) e para no 4º', () => {
    expect(beltOf(289).grau).toBe(0)
    expect(beltOf(290).grau).toBe(1)
    expect(beltOf(1000).grau).toBe(4)
    expect(beltOf(1000).next).toBeNull()
    expect(beltOf(1000).toNextGrau).toBe(0)
  })

  it('título "Faixa verde · 2 graus"', () => {
    expect(beltTitle(beltOf(70))).toBe('Faixa verde · 2 graus')
    expect(beltTitle(beltOf(0))).toBe('Faixa branca · sem grau')
    expect(beltTitle(beltOf(2))).toBe('Faixa branca · 1 grau')
  })

  it('subiu de grau ou de faixa', () => {
    expect(beltUp(1.5, 2)).toBe('grau')
    expect(beltUp(7.5, 8)).toBe('faixa')
    expect(beltUp(2, 3)).toBeNull()
  })

  it('pontos negativos são tratados como zero', () => {
    expect(beltOf(-5).index).toBe(0)
  })
})

describe('rankOf: pontos e sequência a partir dos treinos', () => {
  // Fichas de 2 treinos (A e B). Semanas começando na segunda: 2026-10-05, 12, 19, 26, 11-02, 11-09.
  const T = { A: 'treino-a', B: 'treino-b' }
  const s = (localDate: string, treino: 'A' | 'B', complete = true, o = {}) =>
    makeSession({ localDate, treinoId: T[treino], complete, fichaSize: 2, startedAt: `${localDate}T10:00:00Z`, finishedAt: `${localDate}T11:00:00Z`, ...o })
  const fullWeek = (mon: string, tue: string) => [s(mon, 'A'), s(tue, 'B')]

  it('treino completo vale 1; incompleto (mesmo com uma série) vale 0,5', () => {
    expect(rankOf([s('2026-10-05', 'A'), s('2026-10-06', 'B', false)], '2026-10-07')).toMatchObject({ points: 1.5, streak: 0 })
  })

  it('×1,5 só a partir da semana seguinte à 4ª semana completa; a semana em andamento conta quando completa', () => {
    const weeks = [...fullWeek('2026-10-05', '2026-10-06'), ...fullWeek('2026-10-12', '2026-10-13'), ...fullWeek('2026-10-19', '2026-10-20'), ...fullWeek('2026-10-26', '2026-10-27')]
    const r4 = rankOf(weeks, '2026-10-28')
    expect(r4).toMatchObject({ points: 8, streak: 4, bonus: false })
    const r5 = rankOf([...weeks, s('2026-11-02', 'A')], '2026-11-03')
    expect(r5).toMatchObject({ points: 9.5, streak: 4, bonus: true })
  })

  it('pular uma semana zera a sequência', () => {
    const weeks = [...fullWeek('2026-10-05', '2026-10-06'), ...fullWeek('2026-10-12', '2026-10-13'), ...fullWeek('2026-10-19', '2026-10-20'), ...fullWeek('2026-10-26', '2026-10-27')]
    // semana de 11-02 sem treino; 11-09 volta sem bônus
    const r = rankOf([...weeks, s('2026-11-09', 'A')], '2026-11-10')
    expect(r).toMatchObject({ points: 9, streak: 0, bonus: false })
  })

  it('semana com treino incompleto não é semana completa', () => {
    expect(rankOf([s('2026-10-05', 'A'), s('2026-10-06', 'B', false)], '2026-10-13').streak).toBe(0)
  })

  it('a faixa nunca cai: apagar não existe para pontos, treinos em andamento e apagados não contam', () => {
    const r = rankOf([s('2026-10-05', 'A'), s('2026-10-06', 'B', true, { status: 'in_progress' }), s('2026-10-07', 'B', true, { deletedAt: '2026-10-08T00:00:00Z' })], '2026-10-08')
    expect(r.points).toBe(1)
  })
})
