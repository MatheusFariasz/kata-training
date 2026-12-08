// US6 de ponta a ponta: ficha A, B, C com B feito; o Início sugere A; tocar em C troca o de hoje;
// "Começar treino" abre o C. A troca fica no perfil e vale em outro aparelho da mesma conta.
import { expect, test } from './support/setup'

const pad = (n: number) => String(n).padStart(2, '0')
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

test('fila da semana e troca do treino de hoje', async ({ page, account, seeded }) => {
  const day = today()
  await account.db.from('sessions').insert({
    id: crypto.randomUUID(), ficha_id: seeded.fichaId, treino_id: seeded.treinoIds[1], letter: 'B', treino_name: 'Costas e bíceps',
    color: 'vermelhao', ficha_size: 3, status: 'done', started_at: `${day}T06:00:00Z`, finished_at: `${day}T07:00:00Z`,
    local_date: day, complete: true, counts_in_queue: true,
  }).throwOnError()

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/(Bom dia|Boa tarde|Boa noite), Ana/)
  await expect(page.getByText('1 de 3 na semana')).toBeVisible()
  const semana = page.getByRole('list', { name: 'Semana' })
  await expect(semana.getByRole('listitem')).toHaveText(['Bfeito', 'Ahoje', 'C próximo'])
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('A · Peito e tríceps')

  await semana.getByRole('button', { name: /treinar C hoje/i }).click()
  await expect(page.getByText('Hoje: C · Pernas')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('C · Pernas')
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Sem exercícios ainda')

  // A escolha subiu para o perfil
  await expect
    .poll(async () => (await account.db.from('profiles').select('today_pick').single()).data?.today_pick?.treinoId, { timeout: 45_000 })
    .toBe(seeded.treinoIds[2])
})

test('"Começar treino" abre o treino escolhido', async ({ page, seeded }) => {
  void seeded
  await page.goto('/')
  await page.getByRole('list', { name: 'Semana' }).getByRole('button', { name: /treinar B hoje/i }).click()
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('B · Costas e bíceps')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await expect(page.getByRole('heading', { name: 'Treino B' })).toBeVisible()
  await page.getByRole('button', { name: 'Sair do treino. O progresso fica salvo' }).click()
  await expect(page.getByRole('button', { name: 'Retomar treino · 0/1' })).toBeVisible()
})
