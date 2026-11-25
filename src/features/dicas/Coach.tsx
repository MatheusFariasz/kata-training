// Dicas na primeira visita de cada tela (FR-004): destaque no elemento, "Próxima", "Pular" e "Entendi".
// Vistas ficam em data-model.md › profiles.tips_seen (valem em qualquer celular da conta).
import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { useDb } from '../../app/DbContext'
import { getProfile, markTipsSeen } from '../../data/repos/profile'
import { useLiveQuery } from '../../data/useLiveQuery'
import { TIPS, type TipScreen } from './tips'
import './dicas.css'

const SPOT_PAD = 6
const SHOW_DELAY_MS = 250

interface Box {
  spot: CSSProperties
  tip: CSSProperties
}

/** Posições na tela (position: fixed), com a dica dentro da largura do app. */
function measure(target: Element): Box {
  const app = (document.querySelector('.app') ?? document.body).getBoundingClientRect()
  const vh = window.innerHeight
  const r = target.getBoundingClientRect()
  const low = r.top + r.height / 2 > vh / 2
  const side = { left: app.left + 16, width: Math.max(0, app.width - 32) }
  return {
    spot: {
      left: r.left - SPOT_PAD,
      top: r.top - SPOT_PAD,
      width: r.width + 2 * SPOT_PAD,
      height: Math.min(r.height + 2 * SPOT_PAD, vh * 0.6),
    },
    tip: low ? { ...side, bottom: vh - r.top + 14 } : { ...side, top: Math.min(r.bottom + 14, vh - 170) },
  }
}

/**
 * Coloque na tela: `<Coach screen="ficha" />`. Só aparece se a tela ainda não foi vista e se os
 * elementos marcados com `data-tip` existem. `onDone` serve ao Progresso para sair dos dados de exemplo.
 */
export function Coach({ screen, onStart, onDone }: { screen: TipScreen; onStart?: () => void; onDone?: () => void }) {
  const db = useDb()
  const live = useLiveQuery(async () => (await getProfile(db))?.tipsSeen ?? null, [db])
  const seen = live.status === 'ok' ? live.data : null
  const [steps, setSteps] = useState<[Element, string][] | null>(null)
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const [closed, setClosed] = useState(false)

  const pending = seen !== null && !seen.includes(screen) && !closed

  const finish = () => {
    setClosed(true)
    setSteps(null)
    void markTipsSeen(db, screen).catch(() => undefined)
    onDone?.()
  }

  useEffect(() => {
    if (!pending || steps) return
    onStart?.()
    const t = setTimeout(() => {
      const found = TIPS[screen]
        .map(([id, text]) => [document.querySelector(`[data-tip="${id}"]`), text] as const)
        .filter((x): x is readonly [Element, string] => !!x[0])
        .map(([el, text]) => [el, text] as [Element, string])
      // Nada para mostrar nesta tela agora: conta como vista.
      if (found.length) setSteps(found)
      else finish()
    }, SHOW_DELAY_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, steps, screen])

  const current = steps?.[i]
  useLayoutEffect(() => {
    if (!current) return
    current[0].scrollIntoView?.({ block: 'nearest' })
    setBox(measure(current[0]))
  }, [current])

  if (!pending || !steps || !current || !box) return null
  const last = i === steps.length - 1
  return (
    <div className="coach">
      <div className="cspot" style={box.spot} />
      <div className="ctip" role="dialog" aria-label="Dica" style={box.tip}>
        <p>{current[1]}</p>
        <div className="crow">
          <span>
            {i + 1} de {steps.length}
          </span>
          <span className="cbtns">
            {!last && (
              <button type="button" className="sk" onClick={finish}>
                Pular
              </button>
            )}
            <button type="button" className="nx" onClick={() => (last ? finish() : setI(i + 1))}>
              {last ? 'Entendi' : 'Próxima'}
            </button>
          </span>
        </div>
      </div>
    </div>
  )
}
