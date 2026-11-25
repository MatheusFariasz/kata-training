import { describe, expect, it } from 'vitest'
import { makeSession, makeSetLog } from '../test/factories'
import { attentionTip, groups, monthPhrase, recommendation, stateOf, trends, type ExerciseTrend } from './trends'

/** Uma sessão por dia com uma série do exercício: 1RM = w × (1 + r/30). */
function series(ref: string, sets: [w: number, r: number][], o: { name?: string; warm?: boolean } = {}) {
  const sessions = sets.map((_, i) => {
    const day = `2026-10-${String(i + 1).padStart(2, '0')}`
    return makeSession({ localDate: day, startedAt: `${day}T10:00:00Z`, finishedAt: `${day}T11:00:00Z`, letter: 'A' })
  })
  const logs = sets.map(([w, r], i) =>
    makeSetLog({ sessionId: sessions[i].id, exerciseRef: ref as `lib:${string}`, exerciseName: o.name ?? ref, weightKg: w, reps: r }),
  )
  return { sessions, logs }
}

describe('estado pela variação', () => {
  it('≥ +2% subindo; > −1% igual; abaixo, caiu', () => {
    expect(stateOf(2)).toBe('up')
    expect(stateOf(1.9)).toBe('flat')
    expect(stateOf(-0.9)).toBe('flat')
    expect(stateOf(-1)).toBe('down')
  })
})

describe('trends', () => {
  it('1RM por sessão das últimas 8; variação da última contra 4 sessões antes', () => {
    const { sessions, logs } = series('lib:supino', [[50, 10], [52.5, 10], [55, 10], [57.5, 10], [60, 10], [60, 10], [62.5, 10], [65, 10], [67.5, 10]])
    const [t] = trends(sessions, logs)
    expect(t.history).toHaveLength(8)
    expect(t.history[0]).toBeCloseTo(52.5 * (1 + 10 / 30), 1)
    // última (67,5) contra 4 antes (60)
    expect(t.change).toBeCloseTo(((67.5 - 60) / 60) * 100, 1)
    expect(t.state).toBe('up')
    expect(t.best).toEqual({ w: 67.5, r: 10 })
  })

  it('só entra com 2 sessões ou mais, com carga, sem aquecimento', () => {
    const one = series('lib:a', [[50, 10]])
    const body = series('lib:b', [[0, 20], [0, 22]])
    expect(trends([...one.sessions, ...body.sessions], [...one.logs, ...body.logs])).toEqual([])
  })

  it('parado: igual (±1%) nas últimas sessões', () => {
    const { sessions, logs } = series('lib:rosca', [[30, 10], [30, 10], [30, 10], [30, 10]])
    const [t] = trends(sessions, logs)
    expect(t.state).toBe('flat')
    expect(t.stall).toBe(4)
  })
})

const fake = (name: string, change: number, stall = 0): ExerciseTrend => ({
  exerciseRef: `lib:${name}`, name, letter: 'A', history: [1, 1], change, state: stateOf(change), stall, best: { w: 60, r: 8 }, bestE1rm: 76,
})

describe('grupos e dicas', () => {
  it('"Precisa de atenção" junta os que caíram e os iguais há 3+; "Subindo" do maior para o menor', () => {
    const g = groups([fake('a', 5), fake('b', -4), fake('c', 0.5, 3), fake('d', 0.5, 2), fake('e', 9)])
    expect(g.attention.map((t) => t.name)).toEqual(['b', 'c'])
    expect(g.up.map((t) => t.name)).toEqual(['e', 'a'])
    expect(g.flat.map((t) => t.name)).toEqual(['d'])
  })

  it('dicas de destrave e recomendação', () => {
    expect(attentionTip(fake('b', -4), 0)).toBe('Caiu. Tire 10% da carga e suba de novo')
    expect(attentionTip(fake('c', 0, 3), 0)).toBe('Igual há 3 treinos. Tente +1 repetição só na última série.')
    expect(recommendation(fake('a', 5))).toBe('Subindo. Siga a meta do app.')
  })

  it('frase do mês pela média', () => {
    expect(monthPhrase([fake('a', 5), fake('b', 1)]).text).toBe('Você está mais forte que no mês passado')
    expect(monthPhrase([fake('a', 1)]).text).toBe('Você manteve a força este mês')
    expect(monthPhrase([fake('a', -3)]).text).toBe('Sua força caiu um pouco este mês')
  })
})
