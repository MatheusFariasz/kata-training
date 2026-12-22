import { BELTS, beltOf } from '../../core/belts'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** Tempo estimado treinando 3 vezes por semana, sem bônus. */
function eta(points: number): string {
  if (!points) return 'começo'
  const months = points / 3 / 4.3
  return `${points} pontos · ~${months < 12 ? `${Math.round(months)} ${Math.round(months) === 1 ? 'mês' : 'meses'}` : `${String(Math.round((points / 3 / 52) * 10) / 10).replace('.', ',')} anos`}`
}

/** "Como a faixa funciona" (FR-048). */
export function BeltInfoSheet({ points, onClose }: { points: number; onClose: () => void }) {
  const b = beltOf(points)
  return (
    <Sheet open title="Como a faixa funciona" onClose={onClose}>
      <div className="rule">
        Cada treino com todas as séries vale <b>1</b> ponto. Treino pela metade vale <b>0,5</b>.<br />
        Com <b>4 semanas seguidas</b> de ficha completa, cada treino passa a valer <b>1,5</b>. Pulou uma semana, a sequência zera. A faixa nunca cai.
      </div>
      <span className="lbl">As faixas · cada uma tem 4 graus</span>
      <div className="ladder">
        {BELTS.map((x, i) => (
          <div key={x.name} className={`lr${i === b.index ? ' cur' : ''}`}>
            <span className="sw2" style={{ background: x.color }} aria-hidden="true" />
            <span>
              {x.name}
              {i === b.index ? ' · você' : ''}
            </span>
            <span>{eta(x.points)}</span>
          </div>
        ))}
      </div>
      <p className="mu" style={{ fontSize: 'calc(12px * var(--ts))' }}>
        Tempo estimado treinando 3 vezes por semana, sem bônus. Com o bônus de constância, chega antes. Depois da preta, um grau a cada 50 pontos.
      </p>
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
