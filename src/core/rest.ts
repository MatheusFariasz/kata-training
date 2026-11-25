// Descanso (FR-026): o tempo é contado pelo horário de término, não por tiques,
// então tela bloqueada ou aba em segundo plano não atrasam o relógio.

/** Horário de término (ms desde 1970) de um descanso de `seconds` começando em `now`. */
export const restEndsAt = (now: number, seconds: number): number => now + seconds * 1000

export interface RestLeft {
  /** Segundos restantes, arredondados para cima. */
  seconds: number
  /** 1 no começo, 0 no fim (a água que esvazia). Usa a duração `total` se informada. */
  fraction: number
  over: boolean
}

export function restLeft(endsAt: number, now: number, total?: number): RestLeft {
  const ms = Math.max(0, endsAt - now)
  const seconds = Math.ceil(ms / 1000)
  const length = total ?? seconds
  return { seconds, fraction: length > 0 ? Math.min(1, ms / 1000 / length) : 0, over: ms === 0 }
}

/** "1:30" */
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
