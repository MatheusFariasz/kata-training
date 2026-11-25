// Leituras do treino em andamento, num formato pronto para as telas.
import { planFor, targetFor, type RuleCfg, type Target } from '../../core/progression'
import type { FichaExercise, Session, SetLog, SetValue } from '../../core/types'
import type { KataDb, Local } from '../../data/db'
import { listExercises } from '../../data/repos/fichaExercises'
import { currentSession, lastTimeFor } from '../../data/repos/sessions'
import { sessionLogs } from '../../data/repos/setLogs'

export interface Prefs {
  restS: number
  restWarmS: number
  vibration: boolean
  sound: boolean
}

export const DEFAULT_PREFS: Prefs = { restS: 90, restWarmS: 45, vibration: true, sound: true }

export interface ExerciseState {
  ex: Local<FichaExercise>
  cfg: RuleCfg
  /** Última vez (séries de trabalho). [] = primeira vez. */
  last: SetValue[]
  fresh: boolean
  /** Meta de cada série planejada. */
  plan: Target[]
  /** Tudo o que foi registrado hoje neste exercício (aquecimentos incluídos), em ordem. */
  logs: Local<SetLog>[]
  /** Só as séries de trabalho de hoje. */
  work: Local<SetLog>[]
}

export interface WorkoutView {
  session: Local<Session>
  exercises: ExerciseState[]
  prefs: Prefs
}

export const cfgOf = (e: FichaExercise): RuleCfg => ({ lo: e.repMin, hi: e.repMax, step: e.loadStep })
export const valueOf = (l: SetLog): SetValue => ({ w: l.weightKg, r: l.reps })

/** null quando não há treino em andamento. */
export async function loadWorkout(db: KataDb): Promise<WorkoutView | null> {
  const session = await currentSession(db)
  if (!session) return null
  const [fes, logs, profile] = await Promise.all([listExercises(db, session.treinoId), sessionLogs(db, session.id), db.profiles.get(db.userId)])
  const exercises = await Promise.all(
    fes.map(async (ex) => {
      const last = await lastTimeFor(db, ex.exerciseRef)
      const mine = logs.filter((l) => l.fichaExerciseId === ex.id)
      const cfg = cfgOf(ex)
      return { ex, cfg, last, fresh: !last.length, plan: planFor(last, cfg, ex.sets), logs: mine, work: mine.filter((l) => !l.isWarmup) }
    }),
  )
  const prefs = profile && !profile.deletedAt
    ? { restS: profile.restS, restWarmS: profile.restWarmS, vibration: profile.vibration, sound: profile.sound }
    : DEFAULT_PREFS
  return { session, exercises, prefs }
}

/** Meta da próxima série do exercício (ou da série i). */
export const targetOf = (s: ExerciseState, i = s.work.length): Target => targetFor(s.last, s.cfg, s.ex.sets, s.work.map(valueOf), i)

/** Séries planejadas feitas (a série extra não passa do total). */
export const doneCount = (s: ExerciseState): number => Math.min(s.work.length, s.ex.sets)

/** Completo: todas as séries feitas e sem série extra pedida. */
export const isComplete = (s: ExerciseState, extra = false): boolean => s.work.length >= s.ex.sets && !extra

/** Metas de todas as séries para a lista ("meta: 60×9 · 60×9 · 60×10"). */
export function plannedTargets(s: ExerciseState): Target[] {
  return Array.from({ length: s.ex.sets }, (_, i) => targetFor(s.last, s.cfg, s.ex.sets, s.work.map(valueOf), i))
}
