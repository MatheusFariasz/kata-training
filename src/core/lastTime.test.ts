import { describe, expect, it } from 'vitest'
import { makeSession, makeSetLog } from '../test/factories'
import { lastTime } from './lastTime'

const s1 = makeSession({ startedAt: '2026-11-10T18:00:00.000Z', finishedAt: '2026-11-10T19:00:00.000Z' })
const s2 = makeSession({ startedAt: '2026-11-17T18:00:00.000Z', finishedAt: '2026-11-17T19:00:00.000Z' })
const log = (sessionId: string, position: number, w: number, r: number, o = {}) =>
  makeSetLog({ sessionId, position, weightKg: w, reps: r, exerciseRef: 'lib:supino-reto', ...o })

describe('lastTime', () => {
  it('usa a sessão concluída mais recente, uma série por posição', () => {
    const logs = [log(s1.id, 0, 50, 10), log(s2.id, 1, 60, 8), log(s2.id, 0, 60, 9)]
    expect(lastTime(logs, [s1, s2], 'lib:supino-reto')).toEqual([{ w: 60, r: 9 }, { w: 60, r: 8 }])
  })

  it('ignora aquecimentos', () => {
    const logs = [log(s2.id, 0, 30, 10, { isWarmup: true }), log(s2.id, 1, 60, 9)]
    expect(lastTime(logs, [s2], 'lib:supino-reto')).toEqual([{ w: 60, r: 9 }])
  })

  it('ignora sessões apagadas, em andamento e séries apagadas', () => {
    const gone = makeSession({ startedAt: '2026-11-20T18:00:00.000Z', deletedAt: '2026-11-21T00:00:00.000Z' })
    const now = makeSession({ startedAt: '2026-11-24T18:00:00.000Z', status: 'in_progress', finishedAt: null })
    const logs = [
      log(s1.id, 0, 50, 10),
      log(s1.id, 1, 50, 9, { deletedAt: '2026-11-10T19:00:00.000Z' }),
      log(gone.id, 0, 70, 8),
      log(now.id, 0, 80, 8),
    ]
    expect(lastTime(logs, [s1, gone, now], 'lib:supino-reto')).toEqual([{ w: 50, r: 10 }])
  })

  it('só olha o mesmo exercício; sem histórico, devolve []', () => {
    const logs = [log(s2.id, 0, 60, 9, { exerciseRef: 'lib:remada-curvada' })]
    expect(lastTime(logs, [s2], 'lib:supino-reto')).toEqual([])
  })

  it('sessão concluída só com aquecimento não conta como última vez', () => {
    const logs = [log(s1.id, 0, 50, 10), log(s2.id, 0, 30, 10, { isWarmup: true })]
    expect(lastTime(logs, [s1, s2], 'lib:supino-reto')).toEqual([{ w: 50, r: 10 }])
  })
})
