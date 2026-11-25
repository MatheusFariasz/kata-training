import { fmtSet } from '../../core/progression'
import type { SetLog } from '../../core/types'
import { valueOf } from './queries'

/** Abas "Aquec." e uma por série; as feitas têm ✓ e abrem "Corrigir série N" (FR-021, FR-030). */
export function SetTabs({
  sets,
  work,
  complete,
  warm,
  onWarm,
  onFix,
}: {
  sets: number
  work: SetLog[]
  complete: boolean
  warm: boolean
  onWarm: () => void
  onFix: (log: SetLog, n: number) => void
}) {
  const n = work.length
  const rows = Math.max(sets, n + (complete ? 0 : 1))
  return (
    <div className="stabs" role="group" aria-label="Aquecimento e séries">
      <button type="button" className="aq" aria-pressed={warm} disabled={complete} onClick={onWarm}>
        Aquec.
      </button>
      {Array.from({ length: rows }, (_, i) => {
        const t = work[i]
        if (t)
          return (
            <button key={i} type="button" className="dn" aria-label={`Série ${i + 1}: ${fmtSet(valueOf(t))}. Toque para corrigir`} onClick={() => onFix(t, i + 1)}>
              {i + 1}✓
            </button>
          )
        const now = i === n && !complete && !warm
        return (
          <button key={i} type="button" className={now ? 'on' : undefined} disabled aria-label={`Série ${i + 1}${now ? ', agora' : ''}`}>
            {i + 1}
          </button>
        )
      })}
    </div>
  )
}
