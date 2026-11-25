import { fmtSet } from '../../core/progression'
import { recommendation, type ExerciseTrend } from '../../core/trends'
import { Button } from '../../ui/Button'
import { LineChart } from '../../ui/LineChart'
import { Sheet } from '../../ui/Sheet'

const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Folha do exercício: recorde, 1RM estimado, curva das últimas 8 vezes e uma recomendação (FR-046). */
export function ExerciseTrendSheet({ t, onClose }: { t: ExerciseTrend; onClose: () => void }) {
  return (
    <Sheet open title={t.name} onClose={onClose}>
      <div className="mu">
        Recorde: <b className="fg">{fmtSet(t.best)}</b> · 1RM estimado {kg(t.bestE1rm)} kg
      </div>
      <span className="lbl">1RM estimado nas últimas {t.history.length} vezes</span>
      <LineChart values={t.history} />
      <div className="rule">{recommendation(t)}</div>
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
