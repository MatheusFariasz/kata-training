// Leituras do Início: ficha em uso, semana, card "Hoje" e perfil.
import { estimateMinutes } from '../../core/estimate'
import { localDate } from '../../core/ficha'
import { nextAfterComplete, week, type Week } from '../../core/week'
import type { Ficha, Profile, Treino } from '../../core/types'
import type { KataDb, Local } from '../../data/db'
import { listExercises } from '../../data/repos/fichaExercises'
import { activeFicha } from '../../data/repos/fichas'
import { getProfile } from '../../data/repos/profile'
import { sessionLogs } from '../../data/repos/setLogs'
import { listTreinos } from '../../data/repos/treinos'
import { exerciseStates, type ExerciseState } from '../treino/queries'

export interface HomeView {
  ficha: Local<Ficha> | undefined
  profile: Local<Profile> | undefined
  treinos: Local<Treino>[]
  week: Week
  /** Exercícios do treino de hoje, com meta e recorde. */
  today: ExerciseState[]
  minutes: number
  /** Dia local do último treino concluído do treino de hoje. */
  lastDate: string | null
  /** Semana completa: o treino de "Treinar mesmo assim". */
  extraNext: Treino | null
}

export async function loadHome(db: KataDb, now = new Date()): Promise<HomeView> {
  const [ficha, profile] = await Promise.all([activeFicha(db), getProfile(db)])
  const treinos = ficha ? await listTreinos(db, ficha.id) : []
  const ids = treinos.map((t) => t.id)
  const sessions = ids.length ? await db.sessions.where('treinoId').anyOf(ids).filter((s) => !s.deletedAt).toArray() : []
  const w = week({ treinos, sessions, todayPick: profile?.todayPick ?? null, today: localDate(now) })
  let today: ExerciseState[] = []
  let lastDate: string | null = null
  if (w.today) {
    const fes = await listExercises(db, w.today.id)
    const logs = w.inProgress && w.inProgress.treinoId === w.today.id ? await sessionLogs(db, w.inProgress.id) : []
    today = await exerciseStates(db, fes, logs)
    const id = w.today.id
    lastDate =
      sessions
        .filter((s) => s.treinoId === id && s.status === 'done')
        .sort((a, b) => b.localDate.localeCompare(a.localDate))[0]?.localDate ?? null
  }
  return {
    ficha, profile, treinos, week: w, today, lastDate,
    minutes: w.today ? estimateMinutes(sessions, w.today.id) : 0,
    extraNext: w.complete ? nextAfterComplete(treinos, sessions) : null,
  }
}
