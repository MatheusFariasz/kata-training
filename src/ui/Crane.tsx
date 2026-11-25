// Grou de origami que voa ao subir de grau ou de faixa (FR-042).
import { create } from 'zustand'

const useCrane = create<{ id: number | null }>(() => ({ id: null }))
let seq = 0
const DURATION_MS = 2800

export function flyCrane(): void {
  const id = ++seq
  useCrane.setState({ id })
  setTimeout(() => {
    if (useCrane.getState().id === id) useCrane.setState({ id: null })
  }, DURATION_MS)
}

export function CraneHost() {
  const id = useCrane((s) => s.id)
  if (id === null) return null
  return (
    <div key={id} className="crane" data-testid="crane" aria-hidden="true">
      <svg viewBox="0 0 120 70">
        <g stroke="#5A3D0A" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M8 4 56 40 36 46Z" fill="#E8BC55" />
          <path d="M114 0 62 38 76 48Z" fill="#D9A43A" />
          <path d="M36 46 58 36 80 48 58 56Z" fill="#F2D27A" />
          <path d="M36 46 10 38 30 52Z" fill="#C8922E" />
          <path d="M80 48 104 30 102 26 112 24 98 36 86 52Z" fill="#E8BC55" />
        </g>
        <circle cx="106" cy="27" r="2.4" fill="#C8281E" />
      </svg>
    </div>
  )
}
