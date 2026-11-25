import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSyncScheduler } from './scheduler'

afterEach(() => {
  vi.useRealTimers()
})

describe('createSyncScheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('roda uma vez por vez: pedidos durante a execução viram uma só repetição', async () => {
    let running = 0
    let max = 0
    let runs = 0
    const run = vi.fn(async () => {
      running++
      runs++
      max = Math.max(max, running)
      await new Promise((r) => setTimeout(r, 100))
      running--
    })
    const s = createSyncScheduler({ run, intervalMs: 30_000 })
    void s.trigger()
    void s.trigger()
    void s.trigger()
    await vi.advanceTimersByTimeAsync(500)
    expect(max).toBe(1)
    expect(runs).toBe(2)
    s.stop()
  })

  it('roda a cada 30 s com o app aberto', async () => {
    const run = vi.fn(async () => {})
    const s = createSyncScheduler({ run, intervalMs: 30_000 })
    s.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(run).toHaveBeenCalledTimes(3)
    s.stop()
  })

  it('roda ao voltar a rede e ao voltar o foco', async () => {
    const run = vi.fn(async () => {})
    const s = createSyncScheduler({ run, intervalMs: 30_000 })
    s.start()
    await vi.advanceTimersByTimeAsync(0)
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    window.dispatchEvent(new Event('focus'))
    await vi.advanceTimersByTimeAsync(0)
    expect(run).toHaveBeenCalledTimes(3)
    s.stop()
  })

  it('falha repete com espera crescente de 1 s até 60 s', async () => {
    const times: number[] = []
    const run = vi.fn(async () => {
      times.push(Date.now())
      throw new Error('sem rede')
    })
    const s = createSyncScheduler({ run, intervalMs: 10 * 60_000 })
    const t0 = Date.now()
    void s.trigger()
    await vi.advanceTimersByTimeAsync(200_000)
    const gaps = times.slice(1).map((t, i) => t - times[i])
    expect(times[0] - t0).toBe(0)
    expect(gaps.slice(0, 7)).toEqual([1000, 2000, 4000, 8000, 16000, 32000, 60000])
    s.stop()
  })

  it('sucesso volta a espera para 1 s', async () => {
    let fail = true
    const run = vi.fn(async () => {
      if (fail) throw new Error('x')
    })
    const s = createSyncScheduler({ run, intervalMs: 10 * 60_000 })
    void s.trigger()
    await vi.advanceTimersByTimeAsync(3500)
    expect(run).toHaveBeenCalledTimes(3)
    expect(s.retryDelayMs()).toBe(4000)
    fail = false
    await vi.advanceTimersByTimeAsync(4000)
    expect(s.retryDelayMs()).toBe(1000)
    s.stop()
  })

  it('parar desliga eventos e o intervalo', async () => {
    const run = vi.fn(async () => {})
    const s = createSyncScheduler({ run, intervalMs: 30_000 })
    s.start()
    await vi.advanceTimersByTimeAsync(0)
    s.stop()
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(120_000)
    expect(run).toHaveBeenCalledTimes(1)
  })
})
