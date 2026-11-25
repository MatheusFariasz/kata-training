// Mini curva do 1RM na lista do Progresso.
import type { TrendState } from '../core/trends'

const COLOR: Record<TrendState, string> = { up: 'var(--ok)', flat: 'var(--flat)', down: 'var(--pr)' }

export function Sparkline({ values, state, label }: { values: number[]; state: TrendState; label: string }) {
  const mn = Math.min(...values)
  const mx = Math.max(...values)
  const r = mx - mn || 1
  const pts = values.map((v, i) => [2 + (i * 60) / Math.max(1, values.length - 1), 20 - ((v - mn) / r) * 16])
  const last = pts[pts.length - 1]
  return (
    <svg className="spark" viewBox="0 0 64 24" role="img" aria-label={label}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={COLOR[state]} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill={COLOR[state]} />
    </svg>
  )
}
