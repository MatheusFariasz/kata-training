// Padrões gerados com as cores do tema, como no protótipo: seigaiha (ondas) nos botões e na faixa,
// onda do cabeçalho e textura de papel. Recalcula quando o tema muda.

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) =>
  '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const svgUrl = (s: string) =>
  `url('data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}')`

function seigaiha(fill: string, stroke: string) {
  const c = (x: number, y: number) =>
    `<circle cx='${x}' cy='${y}' r='20' fill='${fill}'/>` +
    [20, 14, 8].map((r) => `<circle cx='${x}' cy='${y}' r='${r}' fill='none' stroke='${stroke}' stroke-width='1.2'/>`).join('')
  const pts = [[20, -10], [0, 0], [40, 0], [20, 10], [0, 20], [40, 20], [20, 30]]
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='20' viewBox='0 0 40 20'>${pts.map(([x, y]) => c(x, y)).join('')}</svg>`)
}

const waveUrl = (c: string) =>
  svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='14' viewBox='0 0 60 14'><path d='M0 7 Q15 -1 30 7 T60 7 V14 H0Z' fill='${c}'/></svg>`)

const PAPER = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .4 0 0 0 0 .32 0 0 0 .9 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`,
)

const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s)

export function applyPatterns(root: HTMLElement = document.documentElement): void {
  const cs = getComputedStyle(root)
  const t = (n: string) => cs.getPropertyValue(n).trim()
  const ac = t('--ac')
  const bg = t('--bg')
  const pr = t('--pr')
  if (!isHex(ac) || !isHex(bg)) return
  const dark = hex(bg).reduce((a, b) => a + b, 0) < 380
  const wv = dark ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.28)'
  const s = root.style
  s.setProperty('--pat-btn', seigaiha(ac, mix(ac, dark ? '#000000' : '#FFFFFF', 0.18)))
  s.setProperty('--pat-band', seigaiha(bg, mix(bg, ac, 0.3)))
  if (isHex(pr)) s.setProperty('--pat-red', seigaiha(pr, mix(pr, dark ? '#000000' : '#FFFFFF', 0.18)))
  s.setProperty('--wv', wv)
  s.setProperty('--wave', waveUrl(wv))
  s.setProperty('--paper', PAPER)
}

/** Aplica agora e sempre que o tema do sistema ou o data-theme mudar. */
export function watchPatterns(): () => void {
  applyPatterns()
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const on = () => applyPatterns()
  mq.addEventListener('change', on)
  const mo = new MutationObserver(on)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    mq.removeEventListener('change', on)
    mo.disconnect()
  }
}
