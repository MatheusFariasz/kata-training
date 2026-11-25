// Leituras da aba Fichas, num formato pronto para a tela.
import type { Ficha, FichaExercise, Treino } from '../../core/types'
import type { KataDb, Local } from '../../data/db'
import { listCustom } from '../../data/repos/customExercises'
import { listExercises } from '../../data/repos/fichaExercises'
import { listFichas } from '../../data/repos/fichas'

export interface TreinoCard {
  treino: Local<Treino>
  exercises: Local<FichaExercise>[]
}

export interface FichasView {
  fichas: Local<Ficha>[]
  active: Local<Ficha> | undefined
  /** Treinos por ficha (para "N treinos" em "Suas fichas"). */
  treinoCount: Record<string, number>
  cards: TreinoCard[]
}

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position

export async function loadFichas(db: KataDb): Promise<FichasView> {
  const fichas = await listFichas(db)
  const active = fichas.find((f) => f.isActive)
  const treinos = await db.treinos.filter((t) => !t.deletedAt).toArray()
  const treinoCount: Record<string, number> = {}
  for (const t of treinos) treinoCount[t.fichaId] = (treinoCount[t.fichaId] ?? 0) + 1
  const mine = treinos.filter((t) => t.fichaId === active?.id).sort(byPosition)
  const exs = mine.length
    ? await db.fichaExercises.where('treinoId').anyOf(mine.map((t) => t.id)).filter((e) => !e.deletedAt).toArray()
    : []
  const cards = mine.map((treino) => ({ treino, exercises: exs.filter((e) => e.treinoId === treino.id).sort(byPosition) }))
  return { fichas, active, treinoCount, cards }
}

export interface TreinoView {
  treino: Local<Treino>
  ficha: Local<Ficha> | undefined
  siblings: number
  exercises: Local<FichaExercise>[]
}

/** null quando o treino não existe mais (excluído aqui ou em outro aparelho). */
export async function loadTreino(db: KataDb, treinoId: string): Promise<TreinoView | null> {
  const treino = await db.treinos.get(treinoId)
  if (!treino || treino.deletedAt) return null
  const ficha = await db.fichas.get(treino.fichaId)
  const siblings = await db.treinos.where('fichaId').equals(treino.fichaId).filter((t) => !t.deletedAt).count()
  return { treino, ficha, siblings, exercises: await listExercises(db, treinoId) }
}

export const loadCustom = listCustom
