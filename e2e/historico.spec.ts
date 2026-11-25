// US7 de ponta a ponta: dois treinos salvos em meses diferentes aparecem no calendário; o card do dia
// e as séries de cada exercício; ‹ e › trocam o mês.
import { expect, test } from './support/setup'

const pad = (n: number) => String(n).padStart(2, '0')
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

test('calendário, card do dia, séries e troca de mês', async ({ page, account, seeded }) => {
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 15)
  const prevMonth = `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`
  const supino = (await account.db.from('ficha_exercises').select('id').eq('exercise_ref', 'lib:supino-reto').single()).data!

  const session = (id: string, day: string, extra = {}) => ({
    id, ficha_id: seeded.fichaId, treino_id: seeded.treinoIds[0], letter: 'A', treino_name: 'Peito e tríceps', color: 'anil',
    ficha_size: 3, status: 'done', started_at: `${day}T12:00:00Z`, finished_at: `${day}T12:45:00Z`, local_date: day,
    complete: false, counts_in_queue: true, ...extra,
  })
  const s1 = crypto.randomUUID()
  const s2 = crypto.randomUUID()
  await account.db.from('sessions').insert([
    session(s1, `${thisMonth}-01`, { effort: 3, energy: 'normal', note: 'Academia cheia.' }),
    session(s2, `${prevMonth}-15`),
  ]).throwOnError()
  await account.db.from('set_logs').insert([
    ...[10, 9].map((reps, position) => ({
      id: crypto.randomUUID(), session_id: s1, ficha_exercise_id: supino.id, exercise_ref: 'lib:supino-reto', exercise_name: 'Supino reto',
      position, weight_kg: 60, reps, is_warmup: false, record_kind: 'none', logged_at: `${thisMonth}-01T12:0${position}:00Z`,
    })),
    {
      id: crypto.randomUUID(), session_id: s2, ficha_exercise_id: supino.id, exercise_ref: 'lib:supino-reto', exercise_name: 'Supino reto',
      position: 0, weight_kg: 55, reps: 10, is_warmup: false, record_kind: 'none', logged_at: `${prevMonth}-15T12:00:00Z`,
    },
  ]).throwOnError()

  await page.goto('/')
  await page.getByRole('link', { name: 'Histórico' }).click()
  await expect(page.getByText(`${MESES[now.getMonth()]} ${now.getFullYear()}`)).toBeVisible()
  await expect(page.getByText('1 treino · 1,1 t · 0 recordes')).toBeVisible()

  await page.getByRole('button', { name: '1, treino A' }).click()
  await expect(page.getByText('A · Peito e tríceps')).toBeVisible()
  await expect(page.getByText('45 min', { exact: false })).toBeVisible()
  await expect(page.getByText('Energia normal')).toBeVisible()
  await expect(page.getByText('Academia cheia.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver séries de cada exercício ›' }).click()
  await expect(page.getByRole('dialog', { name: 'Treino A · Peito e tríceps' })).toContainText('Supino reto60×10, 60×9')
  await page.getByRole('button', { name: 'Fechar' }).click()

  await page.getByRole('button', { name: 'Mês anterior' }).click()
  await expect(page).toHaveURL(new RegExp(`/historico/${prevMonth}$`))
  await expect(page.getByText('1 treino · 0,6 t · 0 recordes')).toBeVisible()
  await page.getByRole('button', { name: 'Mês anterior' }).click()
  await expect(page.getByText('Nenhum treino neste mês.')).toBeVisible()
})
