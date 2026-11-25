import { describe, expect, it } from 'vitest'
import { goalPhrase, nextTarget, planFor, planSession, targetAt, targetFor } from './progression'

const cfg = { lo: 8, hi: 12, step: 2.5 }

describe('nextTarget: progressão dupla por série', () => {
  it('soma 1 rep quando ainda não chegou ao topo da faixa', () => {
    expect(nextTarget({ w: 50, r: 10 }, cfg)).toEqual({ w: 50, r: 11, up: false })
  })

  it('sobe a carga e volta ao mínimo quando chega ao topo', () => {
    expect(nextTarget({ w: 50, r: 12 }, cfg)).toEqual({ w: 52.5, r: 8, up: true })
  })

  it('também sobe quando passou do topo', () => {
    expect(nextTarget({ w: 50, r: 14 }, cfg)).toEqual({ w: 52.5, r: 8, up: true })
  })

  it('não passa do topo ao somar rep', () => {
    expect(nextTarget({ w: 50, r: 11.5 }, cfg).r).toBe(12)
  })

  it('exercício com o peso do corpo só soma reps, sem limite', () => {
    expect(nextTarget({ w: 0, r: 20 }, { lo: 15, hi: 25, step: 2.5 })).toEqual({ w: 0, r: 21, up: false })
    expect(nextTarget({ w: 0, r: 25 }, { lo: 15, hi: 25, step: 2.5 })).toEqual({ w: 0, r: 26, up: false })
  })
})

describe('planSession', () => {
  it('calcula a meta de cada série a partir da mesma série da última vez (aceita pirâmide)', () => {
    const last = [{ w: 50, r: 12 }, { w: 55, r: 10 }, { w: 60, r: 8 }]
    expect(planSession(last, cfg)).toEqual([
      { w: 52.5, r: 8, up: true },
      { w: 55, r: 11, up: false },
      { w: 60, r: 9, up: false },
    ])
  })
})

describe('targetAt: meta da série i durante o treino', () => {
  const plan = [
    { w: 52.5, r: 8, up: true },
    { w: 55, r: 11, up: false },
    { w: 60, r: 9, up: false },
  ]

  it('sem séries feitas, devolve a meta planejada', () => {
    expect(targetAt(plan, [], 0)).toEqual(plan[0])
  })

  it('se você mudou a carga na série anterior, a diferença passa para a próxima', () => {
    const done = [{ w: 55, r: 8 }] // planejado 52,5, fez com 55 (+2,5)
    expect(targetAt(plan, done, 1)).toEqual({ w: 57.5, r: 11, up: false })
  })

  it('série extra repete a última meta do plano', () => {
    const done = [{ w: 52.5, r: 8 }, { w: 55, r: 11 }, { w: 60, r: 9 }]
    expect(targetAt(plan, done, 3)).toEqual({ w: 60, r: 9, up: false })
  })

  it('a carga nunca fica negativa', () => {
    const done = [{ w: 0, r: 8 }]
    expect(targetAt(plan, done, 1).w).toBe(2.5)
    expect(targetAt([{ w: 5, r: 8, up: false }, { w: 5, r: 8, up: false }], [{ w: 0, r: 8 }], 1).w).toBe(0)
  })
})

describe('planFor: uma meta por série da ficha', () => {
  it('com mais séries na ficha do que da última vez, repete a última série', () => {
    expect(planFor([{ w: 50, r: 10 }], cfg, 3)).toEqual([
      { w: 50, r: 11, up: false },
      { w: 50, r: 11, up: false },
      { w: 50, r: 11, up: false },
    ])
  })

  it('com menos séries, usa só as primeiras', () => {
    expect(planFor([{ w: 50, r: 12 }, { w: 50, r: 9 }], cfg, 1)).toEqual([{ w: 52.5, r: 8, up: true }])
  })

  it('primeira vez (sem última vez) não tem plano', () => {
    expect(planFor([], cfg, 3)).toEqual([])
  })
})

describe('targetFor: meta da série, inclusive na primeira vez', () => {
  it('primeira vez: começa sem carga e no mínimo da faixa', () => {
    expect(targetFor([], cfg, 3, [], 0)).toEqual({ w: 0, r: 8, up: false })
  })

  it('primeira vez: depois da 1ª série, repete o que a pessoa fez', () => {
    expect(targetFor([], cfg, 3, [{ w: 40, r: 10 }], 1)).toEqual({ w: 40, r: 10, up: false })
  })

  it('com última vez, segue o plano com o deslocamento', () => {
    expect(targetFor([{ w: 60, r: 8 }, { w: 60, r: 8 }], cfg, 2, [{ w: 62.5, r: 9 }], 1)).toEqual({ w: 62.5, r: 9, up: false })
  })
})

describe('goalPhrase', () => {
  it('explica a meta em uma frase', () => {
    expect(goalPhrase([], true)).toBe('Primeira vez: toque no número e ajuste')
    expect(goalPhrase([{ w: 52.5, r: 8, up: true }, { w: 52.5, r: 8, up: true }], false)).toBe('Subir carga em todas')
    expect(goalPhrase([{ w: 52.5, r: 8, up: true }, { w: 50, r: 11, up: false }, { w: 50, r: 10, up: false }], false)).toBe(
      'Subir carga em 1 série, +1 rep nas outras',
    )
    expect(goalPhrase([{ w: 52.5, r: 8, up: true }, { w: 52.5, r: 8, up: true }, { w: 50, r: 10, up: false }], false)).toBe(
      'Subir carga em 2 séries, +1 rep nas outras',
    )
    expect(goalPhrase([{ w: 50, r: 11, up: false }], false)).toBe('Meta: +1 repetição')
  })
})
