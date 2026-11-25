// Leitura reativa do banco local: a tela atualiza sozinha quando os dados mudam.
import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

export type Live<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'error'; error: unknown }

/** `deps` muda a consulta (como no useEffect). Erro vira estado para a tela mostrar o ErrorState. */
export function useLiveQuery<T>(query: () => Promise<T> | T, deps: unknown[]): Live<T> & { retry: () => void } {
  const [state, setState] = useState<Live<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setState({ status: 'loading' })
    const sub = liveQuery(query).subscribe({
      next: (data) => setState({ status: 'ok', data }),
      error: (error: unknown) => setState({ status: 'error', error }),
    })
    return () => sub.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  return { ...state, retry: () => setAttempt((n) => n + 1) }
}
