import { describe, expect, it } from 'vitest'
import { clock, restEndsAt, restLeft } from './rest'

const t0 = Date.parse('2026-11-24T18:00:00.000Z')

describe('descanso pelo horário de término', () => {
  it('começa com o tempo configurado', () => {
    const end = restEndsAt(t0, 90)
    expect(restLeft(end, t0)).toEqual({ seconds: 90, fraction: 1, over: false })
  })

  it('conta pelo relógio: 30,4 s depois faltam 60 s (arredonda para cima)', () => {
    const end = restEndsAt(t0, 90)
    expect(restLeft(end, t0 + 30_400).seconds).toBe(60)
  })

  it('acaba no horário de término e não fica negativo', () => {
    const end = restEndsAt(t0, 90)
    expect(restLeft(end, t0 + 90_000)).toMatchObject({ seconds: 0, over: true })
    expect(restLeft(end, t0 + 200_000)).toMatchObject({ seconds: 0, over: true, fraction: 0 })
  })

  it('relógio pausado (tela bloqueada) não atrasa: erro máximo de 1 s ao voltar', () => {
    const end = restEndsAt(t0, 90)
    // o app "dormiu" 70,2 s sem nenhum tique e acordou agora
    const left = restLeft(end, t0 + 70_200).seconds
    expect(Math.abs(left - (90 - 70.2))).toBeLessThanOrEqual(1)
  })

  it('mostra m:ss', () => {
    expect(clock(90)).toBe('1:30')
    expect(clock(45)).toBe('0:45')
    expect(clock(5)).toBe('0:05')
  })
})
