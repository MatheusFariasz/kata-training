import { describe, expect, it } from 'vitest'
import { makeSession, makeSetLog } from '../test/factories'
import { completeAfterEdit, deleteImpact, markChanges, moveSession } from './editSession'
import type { Session, SetLog } from './types'

const day = (d: string, o: Partial<Session> = {}) =>
  makeSession({ localDate: d, startedAt: `${d}T18:00:00.000Z`, finishedAt: `${d}T19:00:00.000Z`, ...o })
const log = (s: Session, weightKg: number, reps: number, o: Partial<SetLog> = {}) =>
  makeSetLog({ sessionId: s.id, fichaExerciseId: 'sup', weightKg, reps, loggedAt: s.startedAt, ...o })

describe('markChanges (FR-030)', () => {
  const s1 = day('2026-11-02')
  const s2 = day('2026-11-09')
  const s3 = day('2026-11-16')

  it('carga corrigida: a marca falsa sai e o recorde que ela escondia aparece como surpresa', () => {
    const base = log(s1, 60, 8)
    const wrongFixed = log(s2, 60, 8, { recordKind: 'surprise' })
    const later = log(s3, 62.5, 8)
    expect(markChanges([s1, s2, s3], [later, wrongFixed, base])).toEqual([
      { id: wrongFixed.id, recordKind: 'none' },
      { id: later.id, recordKind: 'surprise' },
    ])
  })

  it('quem continua recorde mantém o tipo; primeiro treino do exercício nunca marca', () => {
    const logs = [log(s1, 60, 8), log(s1, 70, 8, { position: 1 }), log(s2, 75, 8, { recordKind: 'planned' })]
    expect(markChanges([s1, s2], logs)).toEqual([])
  })

  it('segue a ordem dos dias, não a de registro; aquecimento, apagado e em andamento ficam fora', () => {
    const moved = day('2026-10-26', { id: s3.id })
    const live = day('2026-11-20', { status: 'in_progress', finishedAt: null })
    const logs = [
      log(moved, 80, 8, { recordKind: 'surprise' }),
      log(s1, 60, 8),
      log(s2, 100, 8, { isWarmup: true }),
      log(s2, 200, 8, { deletedAt: '2026-11-10T00:00:00Z' }),
      log(live, 90, 8, { recordKind: 'planned' }),
    ]
    expect(markChanges([s1, s2, moved, live], logs)).toEqual([{ id: logs[0].id, recordKind: 'none' }])
  })

  it('dentro do mesmo treino, a segunda série precisa passar da primeira', () => {
    const logs = [log(s1, 60, 8), log(s2, 65, 8), log(s2, 65, 8, { position: 1, recordKind: 'surprise' })]
    expect(markChanges([s1, s2], logs)).toEqual([
      { id: logs[1].id, recordKind: 'surprise' },
      { id: logs[2].id, recordKind: 'none' },
    ])
  })
})

describe('moveSession (FR-032)', () => {
  it('muda o dia, mantém a duração e leva as séries junto', () => {
    const s = day('2026-11-20')
    const { session, logs } = moveSession(s, [log(s, 60, 8, { loggedAt: '2026-11-20T18:05:00.000Z' })], '2026-11-18')
    expect(session).toMatchObject({ localDate: '2026-11-18', startedAt: '2026-11-18T18:00:00.000Z', finishedAt: '2026-11-18T19:00:00.000Z' })
    expect(logs[0].loggedAt).toBe('2026-11-18T18:05:00.000Z')
  })
})

describe('completeAfterEdit (FR-032)', () => {
  const s = day('2026-11-20', { complete: true, planned: [{ id: 'sup', sets: 3 }, { id: 'tri', sets: 2 }] })
  it('compara com o que a ficha previa no dia', () => {
    expect(completeAfterEdit(s, { sup: 3, tri: 2 }, null)).toBe(true)
    expect(completeAfterEdit(s, { sup: 2, tri: 2 }, null)).toBe(false)
  })
  it('treino antigo: vale a ficha atual; se ela não existe mais, fica o original', () => {
    const old = { ...s, planned: null }
    expect(completeAfterEdit(old, { sup: 1 }, [{ id: 'sup', sets: 2 }])).toBe(false)
    expect(completeAfterEdit(old, { sup: 1 }, null)).toBe(true)
    expect(completeAfterEdit(old, { sumiu: 1 }, [{ id: 'sup', sets: 2 }])).toBe(true)
  })
})

describe('deleteImpact (FR-028)', () => {
  it('conta os recordes e mostra a faixa nova quando ela baixa', () => {
    // 8 treinos completos de ficha com 1 treino, no mesmo dia: 8 pontos = faixa amarela
    const list = Array.from({ length: 8 }, () => day('2026-11-20', { fichaSize: 1 }))
    const logs = [log(list[0], 60, 8, { recordKind: 'planned' }), log(list[0], 70, 8, { recordKind: 'surprise' }), log(list[1], 80, 8, { recordKind: 'planned' })]
    const i = deleteImpact(list, logs, list[0].id, '2026-11-20')
    expect(i.records).toBe(2)
    expect(i.belt?.name).toBe('Branca')
    expect(i.belt?.grau).toBe(3)
  })
  it('sem mudança de faixa nem de grau, não fala dela', () => {
    const list = [day('2026-11-20'), day('2026-11-19'), day('2026-11-18')]
    expect(deleteImpact(list, [], list[0].id, '2026-11-20')).toEqual({ records: 0, belt: null })
  })
})
