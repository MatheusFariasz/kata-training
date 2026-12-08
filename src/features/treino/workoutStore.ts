// Estado de tela do treino (data-model.md › Só no aparelho): não vai para o banco.
// O descanso guarda o horário de término (endsAt); o fim dispara um aviso mesmo fora da tela do exercício.
import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { restEndsAt } from '../../core/rest'
import type { SetValue } from '../../core/types'

export interface Rest {
  endsAt: number
  /** Duração total em segundos (para a água que esvazia). */
  total: number
  warm: boolean
}

export interface WorkoutUi {
  /** Exercício aberto (fichaExerciseId). */
  exerciseId: string | null
  warm: boolean
  /** Modo recorde (US2). */
  prMode: boolean
  /** Valores ajustados com − e + ou digitados, antes do Feito. */
  override: SetValue | null
  /** Exercícios em que a pessoa pediu série extra. */
  extra: Record<string, boolean>
  rest: Rest | null
  /** Tocou em Feito durante o descanso: o próximo toque registra. */
  restWarn: boolean
  /** Último registro, para o Desfazer. */
  undo: { logId: string; exerciseId: string } | null
}

const initial: WorkoutUi = { exerciseId: null, warm: false, prMode: false, override: null, extra: {}, rest: null, restWarn: false, undo: null }

export const workoutStore = createStore<WorkoutUi>(() => ({ ...initial }))
export const useWorkoutUi = <T,>(pick: (s: WorkoutUi) => T): T => useStore(workoutStore, pick)

let restTimer: ReturnType<typeof setTimeout> | undefined

// Último exercício aberto, para o toque no aviso do descanso voltar a ele mesmo com o app fechado.
const LAST = 'kata-last-exercise'
function rememberLast(id: string | null) {
  try {
    if (id) localStorage.setItem(LAST, id)
    else localStorage.removeItem(LAST)
  } catch {
    // Sem armazenamento: o aviso abre a lista do treino.
  }
}

/** O exercício aberto por último no treino em andamento. */
export function lastExercise(): string | null {
  try {
    return localStorage.getItem(LAST)
  } catch {
    return null
  }
}
let onRestEnd: ((r: Rest) => void) | null = null

/** A tela registra o que fazer no fim do descanso (aviso, vibração, sino). */
export function setRestEndHandler(fn: ((r: Rest) => void) | null): void {
  onRestEnd = fn
}

export const workout = {
  /** Abre um exercício: começa sem aquecimento e sem ajustes. O descanso continua. */
  open(exerciseId: string) {
    const s = workoutStore.getState()
    if (s.exerciseId === exerciseId) return
    rememberLast(exerciseId)
    workoutStore.setState({ exerciseId, warm: false, prMode: false, override: null, restWarn: false })
  },
  toggleWarm() {
    workoutStore.setState((s) => ({ warm: !s.warm, prMode: false, override: null }))
  },
  togglePrMode() {
    workoutStore.setState((s) => ({ prMode: !s.prMode, override: null }))
  },
  setOverride(v: SetValue | null) {
    workoutStore.setState({ override: v })
  },
  setExtra(exerciseId: string, on: boolean) {
    workoutStore.setState((s) => ({ extra: { ...s.extra, [exerciseId]: on } }))
  },
  warnRest() {
    workoutStore.setState({ restWarn: true })
  },
  /** Depois de registrar: limpa ajustes e guarda o desfazer. */
  logged(undo: WorkoutUi['undo']) {
    workoutStore.setState((s) => ({
      override: null,
      warm: false,
      prMode: false,
      restWarn: false,
      undo,
      extra: undo ? { ...s.extra, [undo.exerciseId]: false } : s.extra,
    }))
  },
  clearUndo() {
    workoutStore.setState({ undo: null })
  },
  startRest(seconds: number, warm: boolean, now = Date.now()) {
    clearTimeout(restTimer)
    if (seconds <= 0) return workout.stopRest()
    const rest: Rest = { endsAt: restEndsAt(now, seconds), total: seconds, warm }
    workoutStore.setState({ rest, restWarn: false })
    restTimer = setTimeout(() => {
      if (workoutStore.getState().rest !== rest) return
      workoutStore.setState({ rest: null, restWarn: false })
      onRestEnd?.(rest)
    }, rest.endsAt - now)
  },
  stopRest() {
    clearTimeout(restTimer)
    workoutStore.setState({ rest: null, restWarn: false })
  },
  /** Treino salvo ou trocado: zera tudo. */
  reset() {
    clearTimeout(restTimer)
    rememberLast(null)
    workoutStore.setState({ ...initial, extra: {} })
  },
}
