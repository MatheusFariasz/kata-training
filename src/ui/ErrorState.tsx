import { Button } from './Button'

/** Estado de erro no lugar do conteúdo de uma tela (FR-056). */
export function ErrorState({
  onRetry,
  title = 'Não foi possível carregar',
  text = 'Seus treinos continuam salvos neste celular. Tente novamente.',
}: {
  onRetry: () => void
  title?: string
  text?: string
}) {
  return (
    <div className="card errc">
      <h2>{title}</h2>
      <p className="mu">{text}</p>
      <Button onClick={onRetry}>Tentar novamente</Button>
    </div>
  )
}
