// US3 de ponta a ponta (quickstart "Concluir"): finalizar com séries abertas, responder o questionário,
// salvar e voltar ao Início; o treino sai da fila da semana e chega concluído à nuvem.
import { expect, test } from './support/setup'

test('concluir o treino com o questionário', async ({ page, account, seeded }) => {
  void seeded
  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await page.getByRole('button', { name: /Supino reto/ }).click()
  await page.getByRole('button', { name: 'Mais 2,5 kg' }).click()
  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByText('Série 1 registrada: 2,5×8')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar à lista' }).click()

  await page.getByRole('button', { name: 'Finalizar treino' }).click()
  await expect(page.getByRole('dialog', { name: 'Faltam séries' })).toContainText('Supino reto, Tríceps corda ainda têm séries abertas.')
  await page.getByRole('button', { name: 'Finalizar mesmo assim' }).click()

  await expect(page.getByRole('heading', { name: 'Treino concluído' })).toBeVisible()
  await expect(page.getByText('20 kg', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '3 · Puxado' }).click()
  await page.getByRole('button', { name: 'Normal' }).click()
  await page.getByRole('button', { name: 'Nenhuma' }).click()
  await page.getByRole('textbox', { name: 'Quer anotar algo?' }).fill('primeiro treino')
  await page.getByRole('button', { name: 'Concluir', exact: true }).click()
  await page.getByRole('button', { name: 'Concluir treino' }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Treino salvo no histórico')).toBeVisible()
  await expect(page.getByRole('button', { name: /Retomar treino/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Começar treino' })).toBeVisible()
  // A saiu da fila: agora está "feito" e o de hoje é o B
  await expect(page.getByRole('list', { name: 'Semana' }).getByRole('listitem').first()).toHaveText('Afeito')
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('B · Costas e bíceps')

  await expect
    .poll(async () => (await account.db.from('sessions').select('status, complete, effort, energy, pain, note')).data, { timeout: 45_000 })
    .toEqual([{ status: 'done', complete: false, effort: 3, energy: 'normal', pain: [], note: 'primeiro treino' }])
})
