// A faixa desenhada, com os graus como listras na ponta (protótipo › beltSvg).
import { BELTS } from '../core/belts'

export function Belt({ index, grau }: { index: number; grau: number }) {
  const b = BELTS[index]
  const black = index === BELTS.length - 1
  const tip = black ? '#C8281E' : '#1A1A1A'
  return (
    <svg className="belt" viewBox="0 0 240 40" role="img" aria-label={`Faixa ${b.name.toLowerCase()}, ${grau} ${grau === 1 ? 'grau' : 'graus'}`}>
      <rect x="0" y="13" width="240" height="14" rx="3" fill={b.color} stroke="rgba(0,0,0,.25)" />
      <rect x="186" y="13" width="46" height="14" fill={tip} />
      {[0, 1, 2, 3].map((j) => (
        <rect key={j} x={192 + j * 9} y="13" width="5" height="14" fill={j < grau ? '#F4EFE3' : 'transparent'} />
      ))}
      <rect x="98" y="7" width="30" height="26" rx="3" fill={b.color} stroke="rgba(0,0,0,.3)" />
      <path d="M104 33 92 40h12l6-7M122 33l12 7h-12l-6-7" fill={b.color} stroke="rgba(0,0,0,.3)" />
    </svg>
  )
}
