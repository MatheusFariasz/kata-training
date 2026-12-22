// Fábricas de dados para os testes: linhas válidas do modelo com o mínimo de digitação.
import type { Ficha, FichaExercise, Profile, Row, Session, SetLog, Treino } from '../core/types'

export const USER_A = '11111111-1111-1111-1111-111111111111'
export const USER_B = '22222222-2222-2222-2222-222222222222'

let n = 0
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
const row = (userId = USER_A): Row => ({
  id: id(),
  userId,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  deletedAt: null,
})

export const makeProfile = (o: Partial<Profile> = {}): Profile => ({
  ...row(),
  id: USER_A,
  name: 'Ana',
  bodyWeightKg: null,
  restS: 90,
  restWarmS: 45,
  vibration: true,
  sound: true,
  soundSet: true,
  soundRest: true,
  soundRecord: true,
  volume: 100,
  textSize: 'md',
  quotes: true,
  theme: 'system',
  tipsSeen: [],
  todayPick: null,
  ...o,
})

export const makeFicha = (o: Partial<Ficha> = {}): Ficha => ({ ...row(), name: 'Ficha', startedOn: '2026-11-01', isActive: true, ...o })

export const makeTreino = (o: Partial<Treino> = {}): Treino => ({
  ...row(),
  fichaId: id(),
  position: 0,
  name: 'Peito e tríceps',
  color: 'anil',
  ...o,
})

export const makeFichaExercise = (o: Partial<FichaExercise> = {}): FichaExercise => ({
  ...row(),
  treinoId: id(),
  exerciseRef: 'lib:supino-reto',
  name: 'Supino reto',
  position: 0,
  sets: 3,
  repMin: 8,
  repMax: 12,
  loadStep: 2.5,
  note: null,
  ...o,
})

export const makeSession = (o: Partial<Session> = {}): Session => ({
  ...row(),
  fichaId: id(),
  treinoId: id(),
  letter: 'A',
  treinoName: 'Peito e tríceps',
  color: 'anil',
  fichaSize: 3,
  status: 'done',
  startedAt: '2026-11-20T18:00:00.000Z',
  finishedAt: '2026-11-20T19:00:00.000Z',
  localDate: '2026-11-20',
  complete: true,
  countsInQueue: true,
  effort: null,
  energy: null,
  pain: null,
  note: null,
  planned: null,
  ...o,
})

export const makeSetLog = (o: Partial<SetLog> = {}): SetLog => ({
  ...row(),
  sessionId: id(),
  fichaExerciseId: id(),
  exerciseRef: 'lib:supino-reto',
  exerciseName: 'Supino reto',
  position: 0,
  weightKg: 60,
  reps: 10,
  isWarmup: false,
  recordKind: 'none',
  loggedAt: '2026-11-20T18:05:00.000Z',
  ...o,
})
