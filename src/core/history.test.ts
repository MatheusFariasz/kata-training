import { describe, expect, it } from 'vitest'
import { makeSession, makeSetLog } from '../test/factories'
import {
  byDay,
  dayRecord,
  effortLabel,
  monthGrid,
  monthKey,
  monthSessions,
  monthSummary,
  parseMonth,
  sessionTags,
  setsByExercise,
  shiftMonth,
} from './history'

const s = (localDate: string, o = {}) =>
  makeSession({ localDate, startedAt: `${localDate}T18:00:00.000Z`, finishedAt: `${localDate}T18:52:00.000Z`, ...o })

describe('grade do mês', () => {
  it('segunda a domingo: novembro de 2026 começa num domingo (6 casas vazias)', () => {
    expect(monthGrid(2026, 10)).toEqual({ year: 2026, month: 10, offset: 6, days: 30 })
    expect(monthGrid(2026, 5).offset).toBe(0) // 1º de junho de 2026 é segunda
  })

  it('chave do mês e navegação', () => {
    expect(monthKey(2026, 0)).toBe('2026-01')
    expect(parseMonth('2026-03')).toEqual({ year: 2026, month: 2 })
    expect(parseMonth('lixo', new Date(2026, 10, 25))).toEqual({ year: 2026, month: 10 })
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 })
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 })
  })
})

describe('treinos do mês', () => {
  const a = s('2026-11-03')
  const b = s('2026-11-10', { energy: 'disposto', pain: ['ombro', 'lombar'], effort: 4 })
  const c = s('2026-11-10', { startedAt: '2026-11-10T20:00:00.000Z', finishedAt: '2026-11-10T20:30:00.000Z' })
  const other = s('2026-10-30')
  const run = makeSession({ localDate: '2026-11-11', status: 'in_progress', finishedAt: null })
  const logs = [
    makeSetLog({ sessionId: a.id, weightKg: 60, reps: 10, loggedAt: '2026-11-03T18:05:00.000Z' }),
    makeSetLog({ sessionId: a.id, weightKg: 30, reps: 10, isWarmup: true }),
    makeSetLog({ sessionId: b.id, weightKg: 100, reps: 5, recordKind: 'surprise' }),
    makeSetLog({ sessionId: c.id, weightKg: 50, reps: 10, recordKind: 'planned' }),
  ]
  const days = monthSessions([a, b, c, other, run], logs, 2026, 10)

  it('só os concluídos do mês, com volume, minutos e recorde', () => {
    expect(days.map((d) => d.session.id)).toEqual([a.id, b.id, c.id])
    expect(days[0]).toMatchObject({ volume: 600, minutes: 52, record: 'none' })
    expect(days[1].record).toBe('surprise')
  })

  it('resumo "N treinos · X t · Y recordes"', () => {
    expect(monthSummary(days)).toBe('3 treinos · 1,6 t · 2 recordes')
    expect(monthSummary([])).toBe('0 treinos · 0 t · 0 recordes')
  })

  it('dois treinos no mesmo dia ficam juntos; dourado vence vermelho', () => {
    const map = byDay(days)
    expect(map.get(10)?.map((d) => d.session.id)).toEqual([b.id, c.id])
    expect(dayRecord(map.get(10)!)).toBe('surprise')
    expect(dayRecord(map.get(3)!)).toBe('none')
  })

  it('esforço e etiquetas de energia, dor e surpresa', () => {
    expect(effortLabel(4)).toBe('4/5 pesado')
    expect(effortLabel(null)).toBeNull()
    expect(sessionTags(days[1]).map((t) => t.text)).toEqual(['Chegou disposto', 'Dor: ombro', 'Dor: lombar', 'Recorde surpresa'])
  })
})

describe('séries de cada exercício', () => {
  it('"60×10, 60×9" na ordem; peso do corpo só as reps', () => {
    const sets = [
      makeSetLog({ fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 1, weightKg: 60, reps: 9, loggedAt: '2026-11-03T18:06:00Z' }),
      makeSetLog({ fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 0, weightKg: 60, reps: 10, loggedAt: '2026-11-03T18:05:00Z' }),
      makeSetLog({ fichaExerciseId: 'bar', exerciseName: 'Barra fixa', position: 0, weightKg: 0, reps: 12, loggedAt: '2026-11-03T18:20:00Z' }),
    ]
    expect(setsByExercise(sets)).toEqual([
      ['Supino reto', '60×10, 60×9'],
      ['Barra fixa', '12'],
    ])
  })
})
