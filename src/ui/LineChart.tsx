// Curva do 1RM estimado nas últimas sessões (folha do exercício no Progresso).
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

export function LineChart({ values }: { values: number[] }) {
  const W = 320
  const H = 120
  const pl = 34
  const pr = 16
  const pt = 20
  const pb = 20
  const n = values.length
  const mn = Math.min(...values) * 0.97
  const mx = Math.max(...values) * 1.02 || 1
  const x = (i: number) => pl + (i * (W - pl - pr)) / Math.max(1, n - 1)
  const y = (v: number) => H - pb - ((v - mn) / (mx - mn || 1)) * (H - pb - pt)
  const desc = values.map(fmt).join(', ')
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`1RM estimado nas últimas ${n} sessões: ${desc} kg`}>
      <line className="axis" x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} />
      <text className="t" x="0" y={y(mn) + 3}>
        {fmt(mn)}
      </text>
      <text className="t" x="0" y={y(mx) + 3}>
        {fmt(mx)}
      </text>
      <polyline className="crest" points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {values.map((v, i) => (
        <circle key={i} className="dot" cx={x(i)} cy={y(v)} r={i === n - 1 ? 5 : 3} />
      ))}
      <text className="t s" x={x(n - 1)} y={y(values[n - 1]) - 10} textAnchor="end">
        {fmt(values[n - 1])} kg
      </text>
      <text className="t" x={pl} y={H - 4}>
        há {n - 1} sessões
      </text>
      <text className="t" x={W - pr} y={H - 4} textAnchor="end">
        última
      </text>
    </svg>
  )
}
