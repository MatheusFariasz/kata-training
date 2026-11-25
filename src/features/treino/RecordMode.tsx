// Peças do modo recorde na tela do exercício (FR-035 a FR-037).
import { fmtKg } from '../../core/ficha'
import { fmtSet } from '../../core/progression'
import type { SetValue } from '../../core/types'

/** "Modo recorde" / "Recorde ao alcance" (cheio em vermelho) / "Sair do modo recorde". */
export function RecordButton({ on, reach, onToggle }: { on: boolean; reach: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`prb${on ? ' on' : reach ? ' hot' : ''}`} data-tip="recorde" aria-pressed={on} onClick={onToggle}>
      {!on && <span className="ds" aria-hidden="true" />}
      {on ? 'Sair do modo recorde' : reach ? 'Recorde ao alcance' : 'Modo recorde'}
    </button>
  )
}

/** Diz se os valores atuais passam do recorde (no modo) ou avisa da surpresa (fora dele). */
export function RecordMessage({ mode, passes, best, value }: { mode: boolean; passes: boolean; best: number; value: SetValue }) {
  if (!mode && !passes) return null
  const [cls, text] = mode
    ? passes
      ? ['', `Passa do seu recorde (1RM ${fmtKg(Math.round(best * 10) / 10)} kg). Pode subir mais se quiser.`]
      : ['no', 'Assim não passa do recorde. Suba a carga ou as reps.']
    : ['gold', `${fmtSet(value)} passa do seu recorde. Se fizer, conta como recorde surpresa.`]
  return (
    <div className={`prmsg ${cls}`} aria-live="polite">
      {text}
    </div>
  )
}
