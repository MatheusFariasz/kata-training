import { fmtSet } from '../../core/progression'
import type { SetLog, SetValue } from '../../core/types'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'
import { targetOf, valueOf, type ExerciseState } from './queries'

const avg = (a: SetValue[]) =>
  a.length
    ? fmtSet({ w: Math.round((a.reduce((t, s) => t + s.w, 0) / a.length) * 10) / 10, r: Math.round((a.reduce((t, s) => t + s.r, 0) / a.length) * 10) / 10 })
    : '–'

/** Tabela de séries (FR-031): série, última vez, meta, hoje e média; tocar numa feita corrige. */
export function SetTableSheet({
  state,
  complete,
  onFix,
  onClose,
}: {
  state: ExerciseState
  complete: boolean
  onFix: (log: SetLog, n: number) => void
  onClose: () => void
}) {
  const { work, last, logs } = state
  const n = work.length
  const rows = Math.max(state.ex.sets, n + (complete ? 0 : 1))
  const metas = Array.from({ length: rows }, (_, i) => targetOf(state, i))
  const warms = logs.filter((l) => l.isWarmup).length
  return (
    <Sheet open title={state.ex.name} onClose={onClose}>
      <div className="log">
        <table>
          <thead>
            <tr>
              <th>Série</th>
              <th>Última</th>
              <th>Meta</th>
              <th>
                Hoje{warms ? <span style={{ textTransform: 'none' }}> +{warms} aq.</span> : null}
              </th>
            </tr>
          </thead>
          <tbody>
            {metas.map((m, i) => {
              const t = work[i]
              const cur = i === n && !complete
              const l = last[i]
              return (
                <tr key={i} className={[cur && 'cur', t && 'click'].filter(Boolean).join(' ') || undefined} onClick={t ? () => onFix(t, i + 1) : undefined}>
                  <td>{i + 1}</td>
                  <td>{l ? fmtSet(l) : '–'}</td>
                  <td>
                    {fmtSet(m)}
                    {m.up && l && m.w > l.w ? <span className="upm">↑</span> : null}
                  </td>
                  <td className={t ? 'dn' : undefined}>
                    {t ? (
                      <button type="button" className="cellfix" aria-label={`Corrigir série ${i + 1}`}>
                        {fmtSet(valueOf(t))}
                      </button>
                    ) : cur ? (
                      'agora'
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              )
            })}
            <tr className="avg">
              <td>Média</td>
              <td>{avg(last)}</td>
              <td>{avg(metas.slice(0, state.ex.sets))}</td>
              <td>{avg(work.map(valueOf))}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mu" style={{ fontSize: 'calc(12px * var(--ts))' }}>
        Toque numa série feita para corrigir.
      </p>
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
