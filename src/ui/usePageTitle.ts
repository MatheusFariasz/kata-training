import { useEffect } from 'react'
import { say } from './announce'

let first = true

/** Título da página e anúncio da tela nova. Na abertura do app o leitor já lê o título sozinho. */
export function usePageTitle(title: string | null): void {
  useEffect(() => {
    if (!title) return
    document.title = `${title} · Kata`
    if (!first) say(title)
    first = false
  }, [title])
}

/** Para telas que só sabem o nome depois de carregar. */
export function PageTitle({ title }: { title: string }): null {
  usePageTitle(title)
  return null
}
