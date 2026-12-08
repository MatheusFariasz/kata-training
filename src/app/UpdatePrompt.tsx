// "Nova versão: toque para atualizar" (T139). Nunca durante um treino: trocar de versão recarrega a página.
import { useLocation } from 'react-router-dom'
import { useUpdate } from './updateState'

export function UpdatePrompt() {
  const { pathname } = useLocation()
  const { ready, apply } = useUpdate()
  if (!ready || !apply || pathname.startsWith('/treino')) return null
  return (
    <button type="button" className="upd" onClick={() => void apply()}>
      Nova versão: toque para atualizar
    </button>
  )
}
