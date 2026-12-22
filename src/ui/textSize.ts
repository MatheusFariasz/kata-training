// Tamanho do texto do app (Feature 2, FR-018). O CSS multiplica cada fonte por --ts (tokens.css).
import { TEXT_SIZES, type TextSize } from '../core/types'

const SAVED = 'kata-text'

export function savedTextSize(): TextSize {
  try {
    const t = localStorage.getItem(SAVED) as TextSize
    return TEXT_SIZES.includes(t) ? t : 'md'
  } catch {
    return 'md'
  }
}

export function applyTextSize(size: TextSize, root: HTMLElement = document.documentElement): void {
  if (size === 'md') root.removeAttribute('data-text')
  else root.setAttribute('data-text', size)
}

/** Aplica e guarda no aparelho: vale também na tela de entrada, depois de sair da conta. */
export function setTextSize(size: TextSize): void {
  applyTextSize(size)
  try {
    localStorage.setItem(SAVED, size)
  } catch {
    // Sem armazenamento: a conta devolve o tamanho ao entrar.
  }
}
