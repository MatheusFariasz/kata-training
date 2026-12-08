// Folhas de bordo caindo depois de salvar o treino (FR-042).
import type { CSSProperties } from 'react'
import { create } from 'zustand'

const COLORS = ['#C0432F', '#D9722B', '#B8862B', '#C8281E']
/** Toda animação termina antes de 3 s (FR-054), contando o atraso de cada folha. */
export const LIFE_MS = 3000

interface Leaf {
  id: number
  style: CSSProperties
  drift?: boolean
}

const useLeaves = create<{ leaves: Leaf[] }>(() => ({ leaves: [] }))
let seq = 0

export function dropLeaves(n = 6): void {
  const batch: Leaf[] = Array.from({ length: n }, (_, i) => ({
    id: ++seq,
    style: {
      left: `${8 + Math.random() * 84}%`,
      animationDelay: `${i * 0.2}s`,
      '--lc': COLORS[i % COLORS.length],
      '--dx': `${Math.random() * 90 - 45}px`,
      '--d': `${1.5 + Math.random() * 0.3}s`,
      '--s': `${0.9 + Math.random() * 0.8}s`,
    } as CSSProperties,
  }))
  useLeaves.setState((s) => ({ leaves: [...s.leaves, ...batch] }))
  const ids = new Set(batch.map((l) => l.id))
  setTimeout(() => useLeaves.setState((s) => ({ leaves: s.leaves.filter((l) => !ids.has(l.id)) })), LIFE_MS)
}

/** Três folhas atravessando a tela de lado (uma vez por dia no Início). */
export function driftLeaves(): void {
  const batch: Leaf[] = [0, 300, 600].map((delay, i) => ({
    id: ++seq,
    drift: true,
    style: {
      top: `${70 + i * 60}px`,
      animationDelay: `${delay}ms`,
      '--lc': COLORS[i % COLORS.length],
      '--d': `${2.1 + i * 0.05}s`,
    } as CSSProperties,
  }))
  useLeaves.setState((s) => ({ leaves: [...s.leaves, ...batch] }))
  const ids = new Set(batch.map((l) => l.id))
  setTimeout(() => useLeaves.setState((s) => ({ leaves: s.leaves.filter((l) => !ids.has(l.id)) })), LIFE_MS)
}

export function LeavesHost() {
  const leaves = useLeaves((s) => s.leaves)
  return (
    <>
      {leaves.map((l) => (
        <span key={l.id} className={`leaf${l.drift ? ' drift' : ''}`} style={l.style} aria-hidden="true">
          <svg viewBox="-12 -12 24 24">
            <path d="M0 -11 C7 -6 8 4 0 11 C-8 4 -7 -6 0 -11Z" fill="var(--lc)" />
            <path d="M0 -9 V11" stroke="rgba(0,0,0,.25)" strokeWidth="1" />
          </svg>
        </span>
      ))}
    </>
  )
}
