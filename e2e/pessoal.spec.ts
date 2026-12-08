// US9 de ponta a ponta (quickstart): "Sair e voltar" e "Outra conta".
// Entra pela tela (sem sessão posta antes), porque sair apaga a sessão e o app não pode recuperá-la.
import { admin, createAccount, deleteByEmail, expect, seedFicha, test } from './support/setup'
import type { Page } from '@playwright/test'

const url = process.env.VITE_SUPABASE_URL!

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

async function signOut(page: Page) {
  await page.getByRole('link', { name: 'Pessoal' }).click()
  await page.getByRole('button', { name: /Sair da conta/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Sair da conta?' })
  await expect(sheet).toContainText('Seus dados continuam salvos na conta')
  await sheet.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
}

test('sair e voltar: mesmos dados, sem baixar de novo', async ({ page }) => {
  const a = await createAccount('Ana Teste')
  try {
    await seedFicha(a)
    await signIn(page, a.email, a.password)
    const hoje = page.getByRole('region', { name: 'Hoje' })
    await expect(hoje).toContainText('A · Peito e tríceps')

    await signOut(page)

    // Os dados já estão no aparelho: com a leitura da nuvem bloqueada, eles aparecem do mesmo jeito.
    await page.route(`${url}/rest/v1/**`, (route) => route.abort())
    await signIn(page, a.email, a.password)
    await expect(hoje).toContainText('A · Peito e tríceps')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/, Ana$/)
  } finally {
    await admin().auth.admin.deleteUser(a.userId)
  }
})

test('outra conta: B não vê nada de A', async ({ page }) => {
  const a = await createAccount('Ana Teste')
  const emailB = `e2e-${crypto.randomUUID()}@kata.test`
  try {
    await seedFicha(a)
    await signIn(page, a.email, a.password)
    await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('A · Peito e tríceps')
    await signOut(page)

    await page.getByRole('textbox', { name: 'Seu nome' }).fill('Bia Nova')
    await page.getByRole('textbox', { name: 'E-mail' }).fill(emailB)
    await page.getByLabel('Senha').fill('segredo123')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('heading', { name: 'Monte sua ficha' })).toBeVisible()
    await expect(page.getByText('Peito e tríceps')).toHaveCount(0)
  } finally {
    await admin().auth.admin.deleteUser(a.userId)
    await deleteByEmail(emailB)
  }
})
