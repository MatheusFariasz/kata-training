// Feature 2, US2 de ponta a ponta: corrigir a carga e o dia de um treino salvo e apagar outro.
import { expect, test } from './support/setup'

const day = (ago: number) => {
  const d = new Date()
  d.setDate(d.getDate() - ago)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

test('corrigir a carga chega à nuvem; apagar tira o treino do Histórico', async ({ page, account, seeded }) => {
  const supino = (await account.db.from('ficha_exercises').select('id').eq('exercise_ref', 'lib:supino-reto').single()).data!
  const id = crypto.randomUUID()
  const today = day(0)
  await account.db.from('sessions').insert({
    id, ficha_id: seeded.fichaId, treino_id: seeded.treinoIds[0], letter: 'A', treino_name: 'Peito e tríceps', color: 'anil', ficha_size: 3,
    status: 'done', started_at: `${today}T12:00:00Z`, finished_at: `${today}T12:45:00Z`, local_date: today, complete: false, counts_in_queue: true,
  }).throwOnError()
  const log = crypto.randomUUID()
  await account.db.from('set_logs').insert({
    id: log, session_id: id, ficha_exercise_id: supino.id, exercise_ref: 'lib:supino-reto', exercise_name: 'Supino reto',
    position: 0, weight_kg: 600, reps: 8, is_warmup: false, record_kind: 'surprise', logged_at: `${today}T12:05:00Z`,
  }).throwOnError()

  await page.goto(`/historico/${today.slice(0, 7)}`)
  await page.getByRole('button', { name: 'Ver séries, editar ou apagar ›' }).click()
  await page.getByRole('button', { name: 'Editar treino' }).click()
  await page.getByRole('button', { name: 'Supino reto, série 1: 600 kg × 8' }).click()
  await page.getByLabel('Carga em kg').fill('60')
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: 'Salvar treino' }).click()
  await expect(page).toHaveURL(/\/historico\/\d{4}-\d{2}$/)
  await expect
    .poll(async () => (await account.db.from('set_logs').select('weight_kg').eq('id', log).single()).data?.weight_kg, { timeout: 15_000 })
    .toBe(60)

  await page.getByRole('button', { name: 'Ver séries, editar ou apagar ›' }).click()
  await page.getByRole('button', { name: 'Apagar treino' }).click()
  await page.getByRole('dialog', { name: 'Apagar este treino?' }).getByRole('button', { name: 'Apagar para sempre' }).click()
  await expect(page.getByText('Nenhum treino neste mês.')).toBeVisible()
  await expect
    .poll(async () => (await account.db.from('sessions').select('deleted_at').eq('id', id).single()).data?.deleted_at, { timeout: 15_000 })
    .toBeTruthy()
})
