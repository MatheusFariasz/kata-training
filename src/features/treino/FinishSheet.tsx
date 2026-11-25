import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** "Faltam séries" (FR-038): lista os exercícios incompletos e confirma. */
export function FinishSheet({ missing, onFinish, onClose }: { missing: string[]; onFinish: () => void; onClose: () => void }) {
  return (
    <Sheet open title="Faltam séries" onClose={onClose}>
      <p className="mu">
        {missing.join(', ')} ainda {missing.length > 1 ? 'têm' : 'tem'} séries abertas. Pode finalizar assim: o que foi feito fica salvo.
      </p>
      <Button onClick={onFinish}>Finalizar mesmo assim</Button>
      <Button variant="ghost" onClick={onClose}>
        Voltar ao treino
      </Button>
    </Sheet>
  )
}
