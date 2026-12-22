// Feature 2, US3, US4 e US5 de ponta a ponta: sons e tamanho do texto ficam na conta; foco nas folhas; título por tela.
import { expect, test } from './support/setup'

test('sons e tamanho do texto valem depois de recarregar e chegam à nuvem', async ({ page, account, seeded }) => {
  void seeded
  await page.goto('/pessoal')
  await expect(page).toHaveTitle('Pessoal · Kata')
  await page.getByRole('button', { name: /^Sons 100%/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Sons' })
  await expect(sheet).toBeFocused()
  await sheet.getByRole('switch', { name: 'Ao registrar série' }).click()
  await sheet.getByRole('button', { name: 'Diminuir Volume' }).click()
  await sheet.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('button', { name: /^Sons 2 de 3 · 90%/ })).toBeFocused()

  await page.getByRole('button', { name: 'Muito grande' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'xl')
  await expect
    .poll(async () => (await account.db.from('profiles').select('sound_set, volume, text_size').eq('id', account.userId).single()).data, { timeout: 15_000 })
    .toEqual({ sound_set: false, volume: 90, text_size: 'xl' })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'xl')
  await expect(page.getByRole('button', { name: /^Sons 2 de 3 · 90%/ })).toBeVisible()
})

test('com o texto Muito grande, "Feito" fica à vista em 360×640', async ({ page, account, seeded }) => {
  void seeded
  await account.db.from('profiles').update({ text_size: 'xl' }).eq('id', account.userId).throwOnError()
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await page.getByRole('button', { name: /Supino reto/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'xl')
  await expect(page.getByRole('button', { name: 'Feito' })).toBeInViewport({ ratio: 1 })
})
