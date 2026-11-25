// Monta as telas de Fichas com um banco de teste e o aviso na base.
import { act, render } from '@testing-library/react'
import Dexie, { type Table } from 'dexie'
import { vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { DbContext } from '../../app/DbContext'
import { closeAccountDb, openAccountDb, type KataDb } from '../../data/db'
import { addExercise } from '../../data/repos/fichaExercises'
import { createFicha } from '../../data/repos/fichas'
import { addTreino, listTreinos, updateTreino } from '../../data/repos/treinos'
import { USER_A } from '../../test/factories'
import { toast, ToastHost } from '../../ui/Toast'
import { FichasPage } from './FichasPage'
import { TreinoDetail } from './TreinoDetail'

export async function openTestDb(): Promise<KataDb> {
  return openAccountDb(USER_A)
}

export async function resetTestDb(): Promise<void> {
  act(() => toast.clear())
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
}

/** Ficha "Hipertrofia" com A (2 exercícios), B (3) e C (vazio). */
export async function seedFicha(db: KataDb) {
  const ficha = await createFicha(db, USER_A, 'Hipertrofia')
  const [a] = await listTreinos(db, ficha.id)
  await updateTreino(db, a.id, { name: 'Peito e tríceps' })
  const b = await addTreino(db, USER_A, ficha.id)
  await updateTreino(db, b.id, { name: 'Costas e bíceps' })
  const c = await addTreino(db, USER_A, ficha.id)
  await updateTreino(db, c.id, { name: 'Pernas' })
  const supino = await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
  await addExercise(db, USER_A, a.id, { ref: 'lib:triceps-corda', name: 'Tríceps corda' })
  for (const [ref, name] of [
    ['lib:puxada-frente', 'Puxada frente'],
    ['lib:remada-curvada', 'Remada curvada'],
    ['lib:rosca-direta', 'Rosca direta'],
  ] as const)
    await addExercise(db, USER_A, b.id, { ref, name })
  return { ficha, a, b, c, supino }
}

export function renderFichas(db: KataDb, path = '/fichas') {
  const router = createMemoryRouter(
    [
      { path: '/fichas', element: <FichasPage /> },
      { path: '/fichas/:treinoId', element: <TreinoDetail /> },
    ],
    { initialEntries: [path] },
  )
  render(
    <DbContext.Provider value={db}>
      <RouterProvider router={router} />
      <ToastHost />
    </DbContext.Provider>,
  )
  return router
}

/**
 * A próxima gravação na tabela falha (simula disco cheio ou banco travado).
 * Dexie entrega outro objeto de tabela dentro da transação, então o espião fica no protótipo.
 */
export function failNextPut(db: KataDb, table: string) {
  const proto = Object.getPrototypeOf(db.table(table)) as Table
  const original = proto.put
  let armed = true
  return vi.spyOn(proto, 'put').mockImplementation(function (this: Table, ...args: Parameters<Table['put']>) {
    if (armed && this.name === table) {
      armed = false
      return Promise.reject(new Error('disco cheio')) as ReturnType<Table['put']>
    }
    return original.apply(this, args)
  })
}
