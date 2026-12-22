// Leituras do treino em andamento, num formato pronto para as telas.
import { DEFAULT_SOUND, soundPrefsOf, type SoundPrefs } from '../../core/sound'
import { planFor, targetFor, type RuleCfg, type Target } from '../../core/progression'
import { bestSet, e1rm, recordReach, safeTarget } from '../../core/records'
import type { FichaExercise, Profile, Session, SetLog, SetValue } from '../../core/types'
import type { KataDb, Local } from '../../data/db'
import { listExercises } from '../../data/repos/fichaExercises'
import { currentSession, historyFor } from '../../data/repos/sessions'
import { sessionLogs } from '../../data/repos/setLogs'

export interface Prefs {
  restS: number
  restWarmS: number
  vibration: boolean
  sound: SoundPrefs
}

export const DEFAULT_PREFS: Prefs = { restS: 90, restWarmS: 45, vibration: true, sound: DEFAULT_SOUND }

export const prefsOf = (p: Profile): Prefs => ({ restS: p.restS, restWarmS: p.restWarmS, vibration: p.vibration, sound: soundPrefsOf(p) })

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
  /** Recorde dos treinos anteriores (0 = sem recorde: sem modo recorde). */
  histBest: number
  histBestSet: SetValue | null
}

export interface WorkoutView {
  session: Local<Session>
  exercises: ExerciseState[]
  prefs: Prefs
}

export const cfgOf = (e: FichaExercise): RuleCfg => ({ lo: e.repMin, hi: e.repMax, step: e.loadStep })
export const valueOf = (l: SetLog): SetValue => ({ w: l.weightKg, r: l.reps })

/** Estado de cada exercício: histórico (última vez, recorde) e o que foi registrado hoje. */
export async function exerciseStates(db: KataDb, fes: Local<FichaExercise>[], logs: Local<SetLog>[] = []): Promise<ExerciseState[]> {
  return Promise.all(
    fes.map(async (ex) => {
      const h = await historyFor(db, ex.exerciseRef)
      const mine = logs.filter((l) => l.fichaExerciseId === ex.id)
      const cfg = cfgOf(ex)
      return {
        ex, cfg, last: h.last, fresh: !h.last.length, plan: planFor(h.last, cfg, ex.sets),
        logs: mine, work: mine.filter((l) => !l.isWarmup), histBest: h.best, histBestSet: h.bestSet,
      }
    }),
  )
}

/** null quando não há treino em andamento. */
export async function loadWorkout(db: KataDb): Promise<WorkoutView | null> {
  const session = await currentSession(db)
  if (!session) return null
  const [fes, logs, profile] = await Promise.all([listExercises(db, session.treinoId), sessionLogs(db, session.id), db.profiles.get(db.userId)])
  const exercises = await exerciseStates(db, fes, logs)
  const prefs = profile && !profile.deletedAt ? prefsOf(profile) : DEFAULT_PREFS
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

/** Recorde agora: o dos treinos anteriores ou o de hoje, se passou. */
export function bestNow(s: ExerciseState): number {
  return Math.max(s.histBest, ...s.work.map((l) => e1rm(l.weightKg, l.reps)))
}

/** O recorde como série (o de hoje, se passou o anterior). */
export function bestSetNow(s: ExerciseState): SetValue | null {
  const today = bestSet(s.work.map(valueOf))
  if (today && e1rm(today.w, today.r) >= s.histBest) return today
  return s.histBestSet
}

/** Tem recorde para tentar (FR-035). Primeira vez ou sem carga: não. */
export const hasRecord = (s: ExerciseState): boolean => s.histBest > 0

/** Meta fora do modo recorde: não vem pronta para recorde (FR-023). */
export function safeTargetOf(s: ExerciseState): Target {
  const raw = targetOf(s)
  if (!hasRecord(s)) return raw
  const n = s.work.length
  const last = s.last.length ? s.last[Math.min(n, s.last.length - 1)] : null
  return safeTarget(raw, last, bestNow(s))
}

/** "Recorde ao alcance": a meta da progressão passaria do recorde (FR-035, sol na lista). */
export const reachOf = (s: ExerciseState, extra = false): boolean =>
  hasRecord(s) && !isComplete(s, extra) && recordReach(targetOf(s), bestNow(s))
