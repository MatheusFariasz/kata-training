// Título de cada rota (Feature 2, FR-021). Exercício e treino da ficha usam o próprio nome (usePageTitle na tela).
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePageTitle } from '../ui/usePageTitle'

const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Início'],
  [/^\/fichas$/, 'Fichas'],
  [/^\/progresso$/, 'Progresso'],
  [/^\/historico\/editar\//, 'Editar treino'],
  [/^\/historico/, 'Histórico'],
  [/^\/pessoal$/, 'Pessoal'],
  [/^\/treino$/, 'Lista do treino'],
  [/^\/treino\/resumo$/, 'Treino concluído'],
  [/^\/entrar$/, 'Entrar'],
  [/^\/nova-senha$/, 'Nova senha'],
  [/^\/primeira-ficha$/, 'Primeira ficha'],
  [/^\/primeira-ficha\/perguntas/, 'Perguntas da ficha'],
]

export const titleFor = (path: string): string | null => TITLES.find(([re]) => re.test(path))?.[1] ?? null

export function RouteTitle() {
  const { pathname } = useLocation()
  usePageTitle(titleFor(pathname))
  // O botão tocado sumiu com a tela anterior: sem isto, o leitor volta ao começo da página.
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body) return
    const main = document.querySelector<HTMLElement>('main')
    main?.setAttribute('tabindex', '-1')
    main?.focus({ preventScroll: true })
  }, [pathname])
  return null
}
