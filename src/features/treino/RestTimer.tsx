import { useEffect, useState } from 'react'
import { clock, restLeft } from '../../core/rest'
import { workout, type Rest } from './workoutStore'

/** Descanso: círculo de água que esvazia, tempo restante e "Pular" (FR-026). */
export function RestTimer({ rest }: { rest: Rest }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [rest])
  const left = restLeft(rest.endsAt, now, rest.total)
  return (
    <div className="rest" role="timer" aria-label={`Descanso: faltam ${clock(left.seconds)}`}>
      <span className="rdrop" aria-hidden="true">
        <i style={{ height: `${left.fraction * 100}%` }} />
      </span>
      <span className="mu rl">{rest.warm ? 'Após aquec.' : 'Descanso'}</span>
      <span className="n">{clock(left.seconds)}</span>
      <button type="button" onClick={() => workout.stopRest()}>
        Pular
      </button>
    </div>
  )
}
