import { describe, expect, it } from 'vitest'
import { bestSet, e1rm, isRecord, recordKind, recordLabel, recordReach, recordSuggestion, safeTarget } from './records'

const cfg = { lo: 8, hi: 12, step: 2.5 }

describe('e1rm (Epley)', () => {
  it('estima o 1RM como carga × (1 + reps/30)', () => {
    expect(e1rm(60, 8)).toBeCloseTo(76)
    expect(e1rm(100, 1)).toBeCloseTo(103.33, 2)
  })

  it('peso do corpo (0 kg) não tem 1RM', () => {
    expect(e1rm(0, 20)).toBe(0)
  })
})

describe('isRecord', () => {
  it('é recorde quando passa do melhor 1RM', () => {
    expect(isRecord({ w: 60, r: 9 }, 76)).toBe(true)
  })

  it('igualar não é recorde (tolerância de arredondamento)', () => {
    expect(isRecord({ w: 60, r: 8 }, 76)).toBe(false)
    expect(isRecord({ w: 60, r: 8 }, 75.97)).toBe(false)
  })

  it('sem recorde anterior ou sem carga, não conta', () => {
    expect(isRecord({ w: 60, r: 9 }, 0)).toBe(false)
    expect(isRecord({ w: 0, r: 30 }, 76)).toBe(false)
  })
})

describe('bestSet', () => {
  it('acha a série com maior 1RM', () => {
    expect(bestSet([{ w: 50, r: 12 }, { w: 60, r: 8 }, { w: 55, r: 10 }])).toEqual({ w: 60, r: 8 })
  })

  it('ignora séries sem carga e lista vazia', () => {
    expect(bestSet([{ w: 0, r: 20 }])).toBeNull()
    expect(bestSet([])).toBeNull()
  })
})

describe('recordSuggestion: o que o modo recorde preenche', () => {
  it('se a meta já passa do recorde, usa a meta', () => {
    expect(recordSuggestion({ w: 60, r: 10 }, 76, { w: 60, r: 8 }, cfg)).toEqual({ w: 60, r: 10 })
  })

  it('senão, parte do recorde atual com +1 rep', () => {
    expect(recordSuggestion({ w: 52.5, r: 8 }, 76, { w: 60, r: 8 }, cfg)).toEqual({ w: 60, r: 9 })
  })

  it('se +1 rep passaria muito do topo da faixa, sobe a carga', () => {
    expect(recordSuggestion({ w: 50, r: 8 }, e1rm(60, 13), { w: 60, r: 13 }, cfg)).toEqual({ w: 62.5, r: 13 })
  })

  it('o resultado sempre passa do recorde', () => {
    const s = recordSuggestion({ w: 40, r: 8 }, 90, { w: 70, r: 9 }, cfg)
    expect(isRecord(s, 90)).toBe(true)
  })
})

describe('safeTarget: fora do modo recorde a meta não vem pronta para recorde', () => {
  it('meta que não bate recorde fica igual', () => {
    expect(safeTarget({ w: 52.5, r: 8 }, { w: 50, r: 12 }, 76)).toEqual({ w: 52.5, r: 8 })
  })

  it('meta que bateria recorde vira igualar a última vez', () => {
    expect(safeTarget({ w: 60, r: 9 }, { w: 60, r: 8 }, 76)).toEqual({ w: 60, r: 8 })
  })

  it('se a última vez também passaria (recorde de outro dia era menor), tira reps até não passar', () => {
    const t = safeTarget({ w: 60, r: 9 }, { w: 60, r: 9 }, 74)
    expect(t.w).toBe(60)
    expect(isRecord(t, 74)).toBe(false)
  })

  it('sem recorde registrado, devolve a meta', () => {
    expect(safeTarget({ w: 60, r: 9 }, null, 0)).toEqual({ w: 60, r: 9 })
  })
})

describe('recordKind: tipo gravado na série', () => {
  it('passou do recorde no modo é planejado; fora do modo é surpresa', () => {
    expect(recordKind({ w: 60, r: 9 }, 76, { mode: true })).toBe('planned')
    expect(recordKind({ w: 60, r: 9 }, 76, { mode: false })).toBe('surprise')
  })

  it('não passou, aquecimento ou sem recorde anterior: none', () => {
    expect(recordKind({ w: 60, r: 8 }, 76, { mode: true })).toBe('none')
    expect(recordKind({ w: 80, r: 9 }, 76, { mode: false, warmup: true })).toBe('none')
    expect(recordKind({ w: 80, r: 9 }, 0, { mode: false })).toBe('none')
  })
})

describe('recordReach: "Recorde ao alcance"', () => {
  it('quando a meta da progressão passaria do recorde', () => {
    expect(recordReach({ w: 60, r: 9 }, 76)).toBe(true)
    expect(recordReach({ w: 60, r: 8 }, 76)).toBe(false)
    expect(recordReach({ w: 60, r: 9 }, 0)).toBe(false)
  })
})

describe('recordLabel: o recorde como série', () => {
  it('"recorde: 60 kg" e "recorde: 9 reps com 60 kg"', () => {
    expect(recordLabel({ w: 60, r: 9 })).toEqual({ weight: 'recorde: 60 kg', reps: 'recorde: 9 reps com 60 kg' })
    expect(recordLabel({ w: 62.5, r: 1 })).toEqual({ weight: 'recorde: 62,5 kg', reps: 'recorde: 1 rep com 62,5 kg' })
  })
})
