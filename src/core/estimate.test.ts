import { describe, expect, it } from 'vitest'
import { makeSession } from '../test/factories'
import { DEFAULT_MINUTES, estimateMinutes } from './estimate'

const T = 'treino-a'
const s = (start: string, min: number, o = {}) =>
  makeSession({ treinoId: T, startedAt: start, finishedAt: new Date(Date.parse(start) + min * 60000).toISOString(), ...o })

describe('tempo estimado', () => {
  it('sem histórico: ~55 min', () => {
    expect(estimateMinutes([], T)).toBe(DEFAULT_MINUTES)
  })

  it('média das últimas sessões do treino, de 5 em 5', () => {
    expect(estimateMinutes([s('2026-11-01T18:00:00Z', 48), s('2026-11-08T18:00:00Z', 62)], T)).toBe(55)
    expect(estimateMinutes([s('2026-11-01T18:00:00Z', 41)], T)).toBe(40)
  })

  it('só as 5 mais recentes; ignora outro treino, em andamento e durações absurdas', () => {
    const old = s('2026-01-01T18:00:00Z', 120)
    const recent = ['02', '03', '04', '05', '06'].map((d) => s(`2026-11-${d}T18:00:00Z`, 30))
    const other = makeSession({ treinoId: 'b', startedAt: '2026-11-07T18:00:00Z', finishedAt: '2026-11-07T20:00:00Z' })
    const run = makeSession({ treinoId: T, status: 'in_progress', finishedAt: null })
    const crazy = s('2026-11-07T18:00:00Z', 600)
    expect(estimateMinutes([old, ...recent, other, run, crazy], T)).toBe(30)
  })
})
