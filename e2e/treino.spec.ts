// US1 de ponta a ponta (quickstart): treino com um toque, Feito no descanso e treino inteiro offline.
import { expect, test } from './support/setup'

test('treino com um toque e Feito no descanso', async ({ page, seeded }) => {
  void seeded
  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino A' }).click()
  await expect(page.getByRole('heading', { name: 'Treino A' })).toBeVisible()

  await page.getByRole('button', { name: /Supino reto/ }).click()
  await expect(page.getByText('Série 1 de 3')).toBeVisible()
  await expect(page.getByText('primeira vez: ajuste a carga')).toBeVisible()
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Mais 2,5 kg' }).click()
  await expect(page.getByRole('button', { name: 'Digitar kg: 20' })).toBeVisible()

  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByText('Série 1 registrada: 20×8')).toBeVisible()
  await expect(page.getByRole('timer')).toHaveAccessibleName(/Descanso: faltam 1:(30|29|28)/)

  // Feito no descanso: avisa, não registra; o segundo toque registra
  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByText(/Ainda faltam 1:\d\d de descanso/)).toBeVisible()
  await expect(page.getByText('Série 2 de 3')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar agora' }).click()
  await expect(page.getByText('Série 2 registrada: 20×8')).toBeVisible()
  await expect(page.getByText('Série 3 de 3')).toBeVisible()
})

test('treino inteiro sem internet; ao voltar a rede, tudo sobe', async ({ page, context, account, seeded }) => {
  void seeded
  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino A' }).click()
  await expect(page.getByRole('heading', { name: 'Treino A' })).toBeVisible()

  await context.setOffline(true)
  for (const name of ['Supino reto', 'Tríceps corda']) {
    await page.getByRole('button', { name: new RegExp(name) }).click()
    await page.getByRole('button', { name: 'Mais 2,5 kg' }).click()
    for (let i = 1; i <= 3; i++) {
      await expect(page.getByText(`Série ${i} de 3`)).toBeVisible()
      if (await page.getByRole('timer').isVisible()) await page.getByRole('button', { name: 'Pular' }).click()
      await page.getByRole('button', { name: 'Feito' }).click()
      await expect(page.getByText(`Série ${i} registrada: 2,5×8`)).toBeVisible()
    }
    await expect(page.getByText('Exercício completo')).toBeVisible()
    await page.getByRole('button', { name: 'Voltar à lista' }).click()
  }
  await expect(page.getByLabel('2 de 2 exercícios completos')).toBeVisible()

  // Nada chegou à nuvem enquanto estava offline
  const count = async () => (await account.db.from('set_logs').select('id', { count: 'exact', head: true })).count
  expect(await count()).toBe(0)

  await context.setOffline(false)
  await expect.poll(count, { timeout: 60_000 }).toBe(6)
  const { data } = await account.db.from('sessions').select('status, letter, treino_name')
  expect(data).toEqual([{ status: 'in_progress', letter: 'A', treino_name: 'Peito e tríceps' }])
})
