// US2 de ponta a ponta: recorde programado (modo recorde, sol vermelho) e recorde surpresa (sol dourado).
import { expect, test } from './support/setup'

test('recorde programado e recorde surpresa', async ({ page, account, seeded }) => {
  // Histórico na nuvem: um treino A concluído com supino 3 × 60×8 (recorde 1RM 76 kg)
  const supino = (await account.db.from('ficha_exercises').select('id').eq('exercise_ref', 'lib:supino-reto').single()).data!
  const past = crypto.randomUUID()
  await account.db.from('sessions').insert({
    id: past, ficha_id: seeded.fichaId, treino_id: seeded.treinoIds[0], letter: 'A', treino_name: 'Peito e tríceps', color: 'anil',
    ficha_size: 3, status: 'done', started_at: '2026-11-17T18:00:00Z', finished_at: '2026-11-17T19:00:00Z', local_date: '2026-11-17',
    complete: true, counts_in_queue: true,
  }).throwOnError()
  await account.db.from('set_logs').insert([0, 1, 2].map((position) => ({
    id: crypto.randomUUID(), session_id: past, ficha_exercise_id: supino.id, exercise_ref: 'lib:supino-reto', exercise_name: 'Supino reto',
    position, weight_kg: 60, reps: 8, is_warmup: false, record_kind: 'none', logged_at: '2026-11-17T18:10:00Z',
  }))).throwOnError()

  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino A' }).click()
  const supinoRow = page.getByRole('button', { name: /Supino reto/ })
  await expect(supinoRow).toHaveAccessibleDescription('Recorde ao alcance')
  await supinoRow.click()

  // A meta normal não vem pronta para recorde: iguala a última vez
  await expect(page.getByRole('button', { name: 'Digitar reps: 8' })).toBeVisible()

  // Recorde programado
  await page.getByRole('button', { name: 'Recorde ao alcance' }).click()
  await expect(page.getByText('recorde: 8 reps com 60 kg')).toBeVisible()
  await page.getByRole('button', { name: 'Tentar recorde' }).click()
  await expect(page.getByText('Recorde! 1RM est. 78 kg')).toBeVisible()

  // Recorde surpresa, fora do modo
  await page.getByRole('button', { name: 'Pular' }).click()
  await expect(page.getByText('Série 2 de 3')).toBeVisible()
  await page.getByRole('button', { name: 'Mais 1 repetição' }).click()
  await expect(page.getByText('60×10 passa do seu recorde. Se fizer, conta como recorde surpresa.')).toBeVisible()
  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByText('Recorde surpresa! 1RM est. 80 kg')).toBeVisible()

  // Os tipos chegaram à nuvem
  await expect
    .poll(async () => {
      const { data } = await account.db.from('set_logs').select('reps, record_kind').neq('session_id', past).order('reps')
      return data
    }, { timeout: 45_000 })
    .toEqual([
      { reps: 9, record_kind: 'planned' },
      { reps: 10, record_kind: 'surprise' },
    ])
})
