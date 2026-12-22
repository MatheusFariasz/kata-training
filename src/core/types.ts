// Tipos do domínio do Kata (specs/001-kata-mvp/data-model.md).
// Nomes em camelCase, como no banco do aparelho; a nuvem usa os mesmos campos em snake_case.

/** Campos comuns de toda linha sincronizada. */
export interface Row {
  id: string
  userId: string
  createdAt: string
  /** Hora local da última edição; a nuvem guarda a própria em updated_at. */
  updatedAt: string
  deletedAt: string | null
}

/** data-model.md › profiles.theme */
export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** Tamanho do texto do app (Feature 2, FR-018): padrão, grande e muito grande. */
export const TEXT_SIZES = ['md', 'lg', 'xl'] as const
export type TextSize = (typeof TEXT_SIZES)[number]

/** data-model.md › treinos.color, na ordem em que são escolhidas ao criar um treino. */
export const TREINO_COLORS = ['anil', 'vermelhao', 'pinheiro', 'ocre', 'ameixa', 'sumi'] as const
export type TreinoColor = (typeof TREINO_COLORS)[number]

/** data-model.md › sessions.status */
export type SessionStatus = 'in_progress' | 'done'

/** data-model.md › sessions.energy */
export const ENERGY_LEVELS = ['cansado', 'normal', 'disposto'] as const
export type Energy = (typeof ENERGY_LEVELS)[number]

/** data-model.md › sessions.pain */
export const PAIN_SPOTS = ['ombro', 'cotovelo', 'lombar', 'joelho', 'outra'] as const
export type PainSpot = (typeof PAIN_SPOTS)[number]

/** data-model.md › set_logs.record_kind */
export type RecordKind = 'none' | 'planned' | 'surprise'

/** data-model.md › custom_exercises.muscles (mesmos códigos da biblioteca) */
export const MUSCLES = ['peito', 'ombro', 'bi', 'tri', 'costas', 'quad', 'glu', 'post', 'abs', 'pant'] as const
export type Muscle = (typeof MUSCLES)[number]

/** data-model.md › ficha_exercises.load_step */
export const LOAD_STEPS = [1, 2, 2.5, 5, 10] as const
export type LoadStep = (typeof LOAD_STEPS)[number]

/** Referência estável de um exercício: biblioteca (`lib:<slug>`) ou próprio (`custom:<uuid>`). */
export type ExerciseRef = `lib:${string}` | `custom:${string}`

export const LETTERS = 'ABCDEF'
export const MAX_TREINOS = 6

export interface TodayPick {
  /** Segunda-feira da semana, AAAA-MM-DD. */
  weekStart: string
  treinoId: string
}

/** data-model.md › profiles (o dono é o próprio id; userId = id). */
export interface Profile extends Row {
  name: string
  bodyWeightKg: number | null
  restS: number
  restWarmS: number
  vibration: boolean
  /** Algum grupo de som ligado; só para versões antigas do app. Use soundPrefsOf. */
  sound: boolean
  soundSet: boolean
  soundRest: boolean
  soundRecord: boolean
  volume: number
  textSize: TextSize
  quotes: boolean
  theme: Theme
  tipsSeen: string[]
  todayPick: TodayPick | null
}

export interface Ficha extends Row {
  name: string
  /** AAAA-MM-DD */
  startedOn: string
  isActive: boolean
}

export interface Treino extends Row {
  fichaId: string
  /** 0–5; a letra é LETTERS[position]. */
  position: number
  name: string
  color: TreinoColor
}

export interface CustomExercise extends Row {
  name: string
  muscles: Muscle[]
}

export interface FichaExercise extends Row {
  treinoId: string
  exerciseRef: ExerciseRef
  name: string
  position: number
  sets: number
  repMin: number
  repMax: number
  loadStep: LoadStep
  note: string | null
}

/** Séries previstas de um exercício no dia do treino. */
export interface PlannedSets {
  /** fichaExerciseId */
  id: string
  sets: number
}

export interface Session extends Row {
  fichaId: string
  treinoId: string
  letter: string
  treinoName: string
  color: TreinoColor
  fichaSize: number
  status: SessionStatus
  startedAt: string
  finishedAt: string | null
  /** Dia no fuso do aparelho, AAAA-MM-DD. */
  localDate: string
  complete: boolean
  countsInQueue: boolean
  effort: number | null
  energy: Energy | null
  /** [] = "Nenhuma"; null = pulou a pergunta. */
  pain: PainSpot[] | null
  note: string | null
  /** O que a ficha previa ao concluir; null (ou ausente) nos treinos de antes da Feature 2. */
  planned: PlannedSets[] | null
}

export interface SetLog extends Row {
  sessionId: string
  fichaExerciseId: string
  exerciseRef: ExerciseRef
  exerciseName: string
  position: number
  /** 0 = peso do corpo. */
  weightKg: number
  reps: number
  isWarmup: boolean
  recordKind: RecordKind
  loggedAt: string
}

export interface PushSubscriptionRow extends Row {
  endpoint: string
  p256dh: string
  auth: string
  userAgent: string | null
}

export interface RestAlarm extends Row {
  subscriptionId: string
  fireAt: string
  status: 'pending' | 'sent' | 'canceled'
  exerciseName: string
  kind: 'rest' | 'test'
}

/** Uma série como as regras enxergam: carga e repetições. */
export interface SetValue {
  w: number
  r: number
}

export const letterOf = (position: number): string => LETTERS[position] ?? '?'
