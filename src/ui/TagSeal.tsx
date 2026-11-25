import type { CSSProperties } from 'react'
import type { TreinoColor } from '../core/types'
import { treinoColorVar } from './theme'

/** Selo (hanko) com a letra e a cor do treino. */
export function TagSeal({ letter, color, small }: { letter: string; color: TreinoColor; small?: boolean }) {
  return (
    <span
      className={`seal${small ? ' sm' : ''}`}
      role="img"
      aria-label={`Treino ${letter}`}
      style={{ '--tc': treinoColorVar(color) } as CSSProperties}
    >
      {letter}
    </span>
  )
}
