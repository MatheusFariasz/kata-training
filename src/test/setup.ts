import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom não tem matchMedia. Por padrão os testes rodam como o app instalado (sem o aviso de instalar);
// o teste do aviso troca isto.
export function setStandalone(on: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('display-mode: standalone') ? on : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}
setStandalone(true)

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
