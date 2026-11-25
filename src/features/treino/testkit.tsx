// Monta as telas do treino com um banco de teste: ficha com treino A (Supino reto 4 × 8–12 com
// última vez 60×8 em todas, e Tríceps corda 3 × 10–15 sem histórico), treino já começado.
// `oldRecord` (padrão) põe um treino mais antigo com 65×8 (1RM 82,3): a meta 60×9 não é recorde.
// Sem ele, o recorde é a própria última vez (60×8, 1RM 76) e a meta 60×9 já passaria.
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { DbContext } from '../../app/DbContext'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { addExercise, updateExercise } from '../../data/repos/fichaExercises'
import { createFicha } from '../../data/repos/fichas'
import { startSession } from '../../data/repos/sessions'
import { listTreinos, updateTreino } from '../../data/repos/treinos'
import { makeSession, makeSetLog, USER_A } from '../../test/factories'
import { LeavesHost } from '../../ui/Leaves'
import { ToastHost } from '../../ui/Toast'
import { WaveCoverHost } from '../../ui/WaveCover'
import { ExerciseScreen } from './ExerciseScreen'
import { SummaryPage } from './SummaryPage'
import { TreinoShell } from './TreinoShell'
import { WorkoutList } from './WorkoutList'
import { workout } from './workoutStore'

export async function seedWorkout(db: KataDb, { start = true, oldRecord = true } = {}) {
  const ficha = await createFicha(db, USER_A, 'Hipertrofia')
  const [a] = await listTreinos(db, ficha.id)
  await updateTreino(db, a.id, { name: 'Peito e tríceps' })
  const supino = await addExercise(db, USER_A, a.id, { ref: 'lib:supino-reto', name: 'Supino reto' })
  await updateExercise(db, supino.id, { sets: 4 })
  const triceps = await addExercise(db, USER_A, a.id, { ref: 'lib:triceps-corda', name: 'Tríceps corda' })
  await updateExercise(db, triceps.id, { repMin: 10, repMax: 15 })
  if (oldRecord) {
    const older = makeSession({
      fichaId: ficha.id, treinoId: a.id, userId: USER_A,
      startedAt: '2026-10-01T18:00:00.000Z', finishedAt: '2026-10-01T19:00:00.000Z', localDate: '2026-10-01',
    })
    await saveRow(db, 'sessions', older)
    await saveRow(db, 'setLogs', makeSetLog({ sessionId: older.id, fichaExerciseId: supino.id, position: 0, weightKg: 65, reps: 8 }))
  }
  // Treino anterior concluído: supino 4 × 60×8
  const past = makeSession({ fichaId: ficha.id, treinoId: a.id, userId: USER_A })
  await saveRow(db, 'sessions', past)
  for (let i = 0; i < 4; i++)
    await saveRow(db, 'setLogs', makeSetLog({ sessionId: past.id, fichaExerciseId: supino.id, position: i, weightKg: 60, reps: 8 }))
  const session = start ? await startSession(db, a.id) : null
  return { ficha, a, supino: { ...supino, sets: 4 }, triceps, session }
}

export function renderWorkout(db: KataDb, path: string) {
  workout.reset()
  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>Início</h1> },
      {
        element: <TreinoShell />,
        children: [
          { path: '/treino/resumo', element: <SummaryPage /> },
          { path: '/treino', element: <WorkoutList /> },
          { path: '/treino/:fichaExerciseId', element: <ExerciseScreen /> },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  render(
    <DbContext.Provider value={db}>
      <RouterProvider router={router} />
      <ToastHost />
      <WaveCoverHost />
      <LeavesHost />
    </DbContext.Provider>,
  )
  return router
}
