import type { Ficha } from '../../core/types'
import { fichaSince } from '../../core/ficha'
import { Sheet } from '../../ui/Sheet'

/** "Suas fichas": a em uso (toque para renomear), as guardadas (toque para usar) e criar ficha. */
export function FichasSheet({
  fichas,
  treinoCount,
  onRename,
  onActivate,
  onCopy,
  onNew,
  onClose,
}: {
  fichas: Ficha[]
  treinoCount: Record<string, number>
  onRename: (f: Ficha) => void
  onActivate: (f: Ficha) => void
  onCopy: () => void
  onNew: () => void
  onClose: () => void
}) {
  const item = (f: Ficha) => {
    const n = treinoCount[f.id] ?? 0
    const sub = `${fichaSince(f.startedOn, n)} · ${f.isActive ? 'toque para renomear' : 'toque para usar'}`
    return (
      <button key={f.id} type="button" className={`fitem${f.isActive ? ' on' : ''}`} onClick={() => (f.isActive ? onRename(f) : onActivate(f))}>
        <span className="rd" aria-hidden="true" />
        <span className="tx">
          <b>{f.name}</b>
          <small>{sub}</small>
        </span>
        {f.isActive && <span className="badge">Em uso</span>}
      </button>
    )
  }
  return (
    <Sheet open title="Suas fichas" onClose={onClose}>
      <div className="flist">{fichas.map(item)}</div>
      <span className="lbl">Criar ficha</span>
      <div className="newf">
        <button type="button" onClick={onCopy}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="8" y="8" width="12" height="12" rx="2" />
            <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
          </svg>
          Copiar a atual
        </button>
        <button type="button" onClick={onNew}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nova
        </button>
      </div>
      <p className="mu" style={{ fontSize: 'calc(12px * var(--ts))' }}>
        Trocar de ficha guarda a atual com todo o histórico dela.
      </p>
    </Sheet>
  )
}
