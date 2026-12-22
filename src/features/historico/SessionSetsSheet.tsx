import { setsByExercise, type DaySession } from '../../core/history'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** O treino aberto: séries de cada exercício (US7, cenário 3), editar e apagar (Feature 2, FR-025). */
export function SessionSetsSheet({ d, onClose, onEdit, onDelete }: { d: DaySession; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const rows = setsByExercise(d.sets)
  return (
    <Sheet open title={`Treino ${d.session.letter} · ${d.session.treinoName}`} onClose={onClose}>
      <div className="menu">
        {rows.map(([name, sets]) => (
          <div key={name} className="li srow">
            <span>{name}</span>
            <span>{sets}</span>
          </div>
        ))}
        {!rows.length && <p className="mu">Nenhuma série registrada.</p>}
      </div>
      <Button onClick={onEdit}>Editar treino</Button>
      <Button variant="danger" onClick={onDelete}>
        Apagar treino
      </Button>
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
