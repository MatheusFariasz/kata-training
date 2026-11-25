import { describe, expect, it } from 'vitest'
import { fmtPct, isSessionComplete, summarize, volume } from './summary'

const s = (w: number, r: number, recordKind: 'none' | 'planned' | 'surprise' = 'none') => ({ w, r, recordKind })

describe('volume', () => {
  it('soma carga × reps; peso do corpo conta 0', () => {
    expect(volume([{ w: 60, r: 10 }, { w: 60, r: 8 }])).toBe(1080)
    expect(volume([{ w: 0, r: 20 }])).toBe(0)
  })
})

describe('summarize', () => {
  const input = {
    previousVolume: 2000,
    exercises: [
      { name: 'Supino reto', sets: [s(60, 10, 'planned'), s(60, 9)], last: [{ w: 60, r: 8 }, { w: 60, r: 8 }] },
      { name: 'Barra fixa', sets: [s(0, 12)], last: [{ w: 0, r: 10 }] },
      { name: 'Crucifixo', sets: [s(20, 12, 'surprise')], last: [] },
      { name: 'Tríceps corda', sets: [], last: [{ w: 25, r: 12 }] },
    ],
  }

  it('volume total e variação contra o último treino da mesma letra', () => {
    const r = summarize(input)
    expect(r.volume).toBe(60 * 10 + 60 * 9 + 20 * 12)
    expect(r.volumeChangePct).toBeCloseTo(((1380 - 2000) / 2000) * 100)
  })

  it('sem treino anterior da mesma letra, não há variação', () => {
    expect(summarize({ ...input, previousVolume: null }).volumeChangePct).toBeNull()
    expect(summarize({ ...input, previousVolume: 0 }).volumeChangePct).toBeNull()
  })

  it('conta recordes do dia e quantos foram surpresa', () => {
    const r = summarize(input)
    expect(r.records).toBe(2)
    expect(r.surprises).toBe(1)
  })

  it('variação de cada exercício; peso do corpo compara reps; sem série é "pulado"', () => {
    expect(summarize(input).rows).toEqual([
      { name: 'Supino reto', changePct: ((1140 - 960) / 960) * 100, skipped: false },
      { name: 'Barra fixa', changePct: 20, skipped: false },
      { name: 'Crucifixo', changePct: null, skipped: false },
      { name: 'Tríceps corda', changePct: null, skipped: true },
    ])
  })
})

describe('isSessionComplete', () => {
  it('completo só com todas as séries planejadas de todos os exercícios', () => {
    expect(isSessionComplete([{ planned: 3, done: 3 }, { planned: 4, done: 5 }])).toBe(true)
    expect(isSessionComplete([{ planned: 3, done: 3 }, { planned: 4, done: 3 }])).toBe(false)
    expect(isSessionComplete([])).toBe(false)
  })
})

describe('fmtPct', () => {
  it('sinal e vírgula, arredondando pelo valor absoluto', () => {
    expect(fmtPct(12.5)).toBe('+12,5%')
    expect(fmtPct(-43.75)).toBe('−43,8%')
    expect(fmtPct(43.75)).toBe('+43,8%')
    expect(fmtPct(-0.01)).toBe('+0%')
  })
})
