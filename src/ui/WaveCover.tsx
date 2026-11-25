// Onda que cobre a tela ao concluir o treino (FR-042).
import type { CSSProperties } from 'react'
import { create } from 'zustand'

const useWave = create<{ id: number | null }>(() => ({ id: null }))
const DURATION_MS = 1500
let seq = 0

export function showWave(): void {
  const id = ++seq
  useWave.setState({ id })
  setTimeout(() => {
    if (useWave.getState().id === id) useWave.setState({ id: null })
  }, DURATION_MS)
}

const crest = (color: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='14' viewBox='0 0 60 14'><path d='M0 7 Q15 -1 30 7 T60 7 V14 H0Z' fill='${color}'/></svg>`)}")`

export function WaveCoverHost() {
  const id = useWave((s) => s.id)
  if (id === null) return null
  const ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#2f5f8f'
  return <div key={id} className="tsu" data-testid="wave-cover" aria-hidden="true" style={{ '--crest': crest(ac) } as CSSProperties} />
}
