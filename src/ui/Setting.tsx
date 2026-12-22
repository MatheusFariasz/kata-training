// Linhas de ajuste: chave e − valor +.
import { say } from './announce'

export function Stepper({ label, sub, value, min, max, step, format, onChange }: {
  label: string
  sub?: string
  value: number
  min: number
  max: number
  step: number
  format: (v: number) => string
  onChange: (v: number) => void
}) {
  const go = (v: number) => {
    onChange(v)
    say(format(v))
  }
  return (
    <div className="set">
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <div className="mini">
        <button type="button" aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => go(Math.max(min, value - step))}>
          −
        </button>
        <span className="n">{format(value)}</span>
        <button type="button" aria-label={`Aumentar ${label}`} disabled={value >= max} onClick={() => go(Math.min(max, value + step))}>
          +
        </button>
      </div>
    </div>
  )
}

export function Toggle({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="set">
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <button type="button" className="sw" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  )
}

export function Segment<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="set">
      <span>{label}</span>
      <div className="tseg" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
