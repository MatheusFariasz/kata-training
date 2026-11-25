import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Sem globais no Vitest, a limpeza do Testing Library precisa ser registrada aqui.
afterEach(() => {
  cleanup()
})

// Relógio falso: use `useFakeNow('2026-11-22T10:00:00-03:00')` no teste; volta ao normal depois de cada teste.
export function useFakeNow(iso: string) {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  vi.setSystemTime(new Date(iso))
}

afterEach(() => {
  vi.useRealTimers()
})
