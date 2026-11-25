import type { CSSProperties } from 'react'

/** Sol do recorde: vermelho quando planejado, dourado com raios quando surpresa. */
export function Sun({ kind, size }: { kind: 'planned' | 'surprise'; size?: number }) {
  return (
    <span
      className="sun"
      role="img"
      data-kind={kind}
      aria-label={kind === 'planned' ? 'Recorde planejado' : 'Recorde surpresa'}
      style={size ? ({ '--sun': `${size}px` } as CSSProperties) : undefined}
    >
      <i />
    </span>
  )
}
