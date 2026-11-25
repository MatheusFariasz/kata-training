import { describe, expect, it } from 'vitest'
import { makeSession, makeTreino } from '../test/factories'
import { greeting, inWeek, longDate, nextAfterComplete, shortDate, week, weekStart } from './week'

const A = makeTreino({ position: 0, name: 'Peito' })
const B = makeTreino({ position: 1, name: 'Costas' })
const C = makeTreino({ position: 2, name: 'Pernas' })
const treinos = [C, A, B]
// 2026-11-25 é quarta-feira; a semana vai de 23 (seg) a 29 (dom)
const TODAY = '2026-11-25'
const done = (t: typeof A, localDate: string, o = {}) =>
  makeSession({ treinoId: t.id, localDate, startedAt: `${localDate}T18:00:00.000Z`, finishedAt: `${localDate}T19:00:00.000Z`, ...o })

describe('semana', () => {
  it('segunda a domingo pelo dia local', () => {
    expect(weekStart('2026-11-25')).toBe('2026-11-23')
    expect(weekStart('2026-11-23')).toBe('2026-11-23')
    expect(weekStart('2026-11-29')).toBe('2026-11-23')
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(inWeek('2026-11-22', TODAY)).toBe(false)
    expect(inWeek('2026-11-29', TODAY)).toBe(true)
  })
})

describe('fila', () => {
  it('B feito: hoje é A, depois C; "N de M"', () => {
    const w = week({ treinos, sessions: [done(B, '2026-11-24')], todayPick: null, today: TODAY })
    expect(w.done).toEqual([B])
    expect(w.today).toBe(A)
    expect(w.next).toEqual([C])
    expect(w.total).toBe(3)
    expect(w.complete).toBe(false)
  })

  it('treinos da semana passada não contam; a fila recomeça na segunda', () => {
    const w = week({ treinos, sessions: [done(A, '2026-11-22'), done(B, '2026-11-21')], todayPick: null, today: TODAY })
    expect(w.done).toEqual([])
    expect(w.today).toBe(A)
  })

  it('"Treinar mesmo assim" (counts_in_queue = false) não conta na fila', () => {
    const w = week({ treinos, sessions: [done(A, '2026-11-24', { countsInQueue: false })], todayPick: null, today: TODAY })
    expect(w.done).toEqual([])
  })

  it('a escolha de hoje vai para a frente, só nesta semana', () => {
    expect(week({ treinos, sessions: [], todayPick: { weekStart: '2026-11-23', treinoId: C.id }, today: TODAY }).today).toBe(C)
    expect(week({ treinos, sessions: [], todayPick: { weekStart: '2026-11-16', treinoId: C.id }, today: TODAY }).today).toBe(A)
  })

  it('escolha de um treino já feito é ignorada', () => {
    const w = week({ treinos, sessions: [done(C, '2026-11-24')], todayPick: { weekStart: '2026-11-23', treinoId: C.id }, today: TODAY })
    expect(w.today).toBe(A)
  })

  it('treino em andamento é o de hoje', () => {
    const run = makeSession({ treinoId: B.id, status: 'in_progress', finishedAt: null, localDate: TODAY })
    const w = week({ treinos, sessions: [run], todayPick: null, today: TODAY })
    expect(w.today).toBe(B)
    expect(w.inProgress).toBe(run)
  })

  it('semana completa', () => {
    const w = week({ treinos, sessions: [done(A, '2026-11-23'), done(B, '2026-11-24'), done(C, '2026-11-25')], todayPick: null, today: TODAY })
    expect(w.today).toBeNull()
    expect(w.complete).toBe(true)
    expect(w.done).toEqual([A, B, C])
  })

  it('"Treinar mesmo assim" pega o próximo da ordem depois do último feito', () => {
    expect(nextAfterComplete(treinos, [done(A, '2026-11-23'), done(B, '2026-11-24'), done(C, '2026-11-25')])).toBe(A)
    expect(nextAfterComplete(treinos, [done(A, '2026-11-23')])).toBe(B)
    expect(nextAfterComplete(treinos, [])).toBe(A)
  })
})

describe('textos', () => {
  it('data, data curta e saudação', () => {
    expect(longDate(new Date(2026, 10, 23))).toBe('Segunda, 23 de novembro')
    expect(shortDate('2026-11-17')).toBe('ter, 17 nov')
    expect(greeting(8)).toBe('Bom dia')
    expect(greeting(13)).toBe('Boa tarde')
    expect(greeting(20)).toBe('Boa noite')
  })
})
