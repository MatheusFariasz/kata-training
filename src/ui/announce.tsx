// Anúncios para o leitor de tela (Feature 2, FR-021 a FR-024). Uma mensagem por vez, numa região do app.
// Com uma folha aberta, quem fala é a região de dentro dela: o VoiceOver ignora o que está fora do diálogo.
import { useLayoutEffect } from 'react'
import { create } from 'zustand'

const useAnnouncer = create<{ text: string; sheets: number }>(() => ({ text: '', sheets: 0 }))
let clear: ReturnType<typeof setTimeout> | undefined
const CLEAR_MS = 3000

export function say(text: string): void {
  clearTimeout(clear)
  // A mesma frase duas vezes só é lida de novo se o texto mudar.
  useAnnouncer.setState((s) => ({ text: s.text === text ? `${text}\u00a0` : text }))
  clear = setTimeout(() => useAnnouncer.setState({ text: '' }), CLEAR_MS)
}

export function resetAnnouncer(): void {
  clearTimeout(clear)
  useAnnouncer.setState({ text: '' })
}

export function LiveRegion({ sheet = false }: { sheet?: boolean }) {
  const { text, sheets } = useAnnouncer()
  useLayoutEffect(() => {
    if (!sheet) return
    useAnnouncer.setState((s) => ({ sheets: s.sheets + 1 }))
    return () => useAnnouncer.setState((s) => ({ sheets: s.sheets - 1 }))
  }, [sheet])
  return (
    <div className="sr-only" aria-live="polite" data-testid="live">
      {sheet || !sheets ? text : ''}
    </div>
  )
}
