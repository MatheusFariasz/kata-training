// Acessibilidade (axe, WCAG 2.1 AA) das telas principais nos temas claro e escuro.
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './support/setup'

async function audit(page: Page, label: string) {
  await page.waitForTimeout(500) // animações de entrada terminam (cor final)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const found = violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} — ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`))
  expect.soft(found, label).toEqual([])
}

for (const theme of ['light', 'dark'] as const) {
  test(`telas sem problemas de acessibilidade no tema ${theme === 'light' ? 'claro' : 'escuro'}`, async ({ page, account, seeded }) => {
    await account.db.from('profiles').update({ theme }).eq('id', account.userId).throwOnError()
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(page.getByRole('button', { name: 'Começar treino' })).toBeVisible()
    await audit(page, 'Início')
    for (const [path, ready] of [
      ['/fichas', /^Treino A/],
      [`/fichas/${seeded.treinoIds[0]}`, /Supino reto/],
      ['/historico', 'Mês anterior'],
      ['/progresso', /Como funciona/],
      ['/pessoal', 'Editar'],
    ] as const) {
      await page.goto(path)
      await expect(page.getByRole('button', { name: ready }).first()).toBeVisible()
      await audit(page, path)
    }
    await page.goto('/')
    await page.getByRole('button', { name: 'Começar treino' }).click()
    await expect(page.getByRole('heading', { name: 'Treino A' })).toBeVisible()
    await audit(page, 'Lista do treino')
    await page.getByRole('button', { name: /Supino reto/ }).click()
    await page.getByRole('button', { name: 'Feito' }).click()
    await expect(page.getByRole('timer')).toBeVisible()
    await audit(page, 'Exercício no descanso')
    await page.goto('/treino/resumo')
    await expect(page.getByRole('heading', { name: 'Treino concluído' })).toBeVisible()
    await audit(page, 'Resumo')
  })
}

test('entrada sem problemas de acessibilidade', async ({ page }) => {
  await page.goto('/entrar')
  await expect(page.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
  await audit(page, 'Crie sua conta')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await audit(page, 'Entrar')
})
