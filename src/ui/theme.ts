// Tema claro/escuro (data-model.md › profiles.theme). `system` segue o celular.
import type { Theme, TreinoColor } from '../core/types'

const META_LIGHT = '#EFE9DC'
const META_DARK = '#0E1A2B'

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
  const dark = theme === 'dark' || (theme === 'system' && matchMedia?.('(prefers-color-scheme: dark)').matches)
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (theme !== 'system') m.setAttribute('content', dark ? META_DARK : META_LIGHT)
  })
}

export const TREINO_COLOR_LABEL: Record<TreinoColor, string> = {
  anil: 'Anil',
  vermelhao: 'Vermelhão',
  pinheiro: 'Pinheiro',
  ocre: 'Ocre',
  ameixa: 'Ameixa',
  sumi: 'Sumi',
}

export const treinoColorVar = (c: TreinoColor): string => `var(--t-${c})`
