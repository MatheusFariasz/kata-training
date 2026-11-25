// Quando sincronizar (research R3): ao abrir, ao voltar a rede, ao voltar o foco e a cada 30 s com o
// app aberto. Uma execução por vez; falha repete com espera de 1 s, 2 s, 4 s… até 60 s.

export interface SchedulerOptions {
  run: () => Promise<void>
  intervalMs?: number
  minRetryMs?: number
  maxRetryMs?: number
}

export interface SyncScheduler {
  start(): void
  stop(): void
  trigger(): Promise<void>
  /** Espera usada na última repetição agendada (1 s quando está tudo bem). */
  retryDelayMs(): number
}

export function createSyncScheduler({
  run,
  intervalMs = 30_000,
  minRetryMs = 1_000,
  maxRetryMs = 60_000,
}: SchedulerOptions): SyncScheduler {
  let running: Promise<void> | null = null
  let again = false
  let nextWait = minRetryMs
  let lastWait = minRetryMs
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let intervalTimer: ReturnType<typeof setInterval> | undefined
  let stopped = false

  const onVisible = () => {
    if (document.visibilityState === 'visible') void trigger()
  }
  const onEvent = () => void trigger()

  async function loop() {
    do {
      again = false
      try {
        await run()
        nextWait = lastWait = minRetryMs
        clearTimeout(retryTimer)
        retryTimer = undefined
      } catch {
        if (!stopped) {
          clearTimeout(retryTimer)
          lastWait = nextWait
          retryTimer = setTimeout(() => void trigger(), nextWait)
          nextWait = Math.min(nextWait * 2, maxRetryMs)
        }
      }
    } while (again && !stopped)
  }

  function trigger(): Promise<void> {
    if (running) {
      again = true
      return running
    }
    running = loop().finally(() => {
      running = null
    })
    return running
  }

  return {
    start() {
      stopped = false
      window.addEventListener('online', onEvent)
      window.addEventListener('focus', onEvent)
      document.addEventListener('visibilitychange', onVisible)
      intervalTimer = setInterval(() => void trigger(), intervalMs)
      void trigger()
    },
    stop() {
      stopped = true
      window.removeEventListener('online', onEvent)
      window.removeEventListener('focus', onEvent)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(intervalTimer)
      clearTimeout(retryTimer)
    },
    trigger,
    retryDelayMs: () => lastWait,
  }
}
