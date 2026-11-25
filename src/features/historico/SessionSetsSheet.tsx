import { setsByExercise, type DaySession } from '../../core/history'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** As séries feitas de cada exercício do treino (US7, cenário 3). */
export function SessionSetsSheet({ d, onClose }: { d: DaySession; onClose: () => void }) {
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
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
