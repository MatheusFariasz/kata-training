// Sol nascendo no recorde (FR-037): vermelho no programado, dourado com raios na surpresa.
import { create } from 'zustand'

const useSunrise = create<{ shows: { id: number; gold: boolean }[] }>(() => ({ shows: [] }))
let seq = 0
const DURATION_MS = 2200

export function showSunrise(gold: boolean): void {
  const id = ++seq
  useSunrise.setState((s) => ({ shows: [...s.shows, { id, gold }] }))
  setTimeout(() => useSunrise.setState((s) => ({ shows: s.shows.filter((x) => x.id !== id) })), DURATION_MS)
}

export function SunriseHost() {
  const shows = useSunrise((s) => s.shows)
  return (
    <>
      {shows.map((s) => (
        <div key={s.id} className={`sunrise${s.gold ? ' gold' : ''}`} data-testid={s.gold ? 'sunrise-gold' : 'sunrise-red'} aria-hidden="true">
          <i />
        </div>
      ))}
    </>
  )
}
