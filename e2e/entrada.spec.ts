// US5 de ponta a ponta: criar conta por e-mail e ficha pronta; "Esqueci a senha" com o link pego
// no Mailpit do Supabase local; aviso de instalar no navegador comum e não no app instalado.
import { admin, createAccount, deleteByEmail, expect, test } from './support/setup'

const MAILPIT = 'http://127.0.0.1:54324'

async function resetLink(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()
    const id = list.messages?.[0]?.ID
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()
      const html: string = msg.HTML || msg.Text
      const link = html.match(/href="([^"]*verify[^"]*)"/)?.[1] ?? html.match(/(http[^\s"]*verify[^\s"]*)/)?.[1]
      if (link) return link.replace(/&amp;/g, '&')
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('E-mail de redefinição não chegou')
}

test('criar conta por e-mail e ficha pronta (3 dias, Hipertrofia, Começando)', async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@kata.test`
  try {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Seu nome' }).fill('Bia Nova')
    await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
    await page.getByLabel('Senha').fill('segredo123')
    await page.getByRole('button', { name: 'Criar conta' }).click()

    await expect(page.getByRole('heading', { name: 'Monte sua ficha' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Seções' })).toHaveCount(0)
    await page.getByRole('button', { name: /Ficha pronta/ }).click()
    await page.getByRole('button', { name: /3 dias/ }).click()
    await page.getByRole('button', { name: 'Hipertrofia' }).click()
    await page.getByRole('button', { name: 'Começando agora' }).click()

    await expect(page).toHaveURL(/\/fichas$/)
    for (const [l, n] of [['A', 'Peito, ombro e tríceps'], ['B', 'Costas e bíceps'], ['C', 'Pernas']])
      await expect(page.getByRole('button', { name: `Treino ${l}: ${n}, 3 exercícios` })).toBeVisible()

    // O perfil nasceu com o nome e a ficha subiu para a nuvem
    const { data: users } = await admin().auth.admin.listUsers({ perPage: 1000 })
    const id = users.users.find((u) => u.email === email)!.id
    await expect
      .poll(async () => (await admin().from('ficha_exercises').select('id, treinos!inner(user_id)').eq('treinos.user_id', id)).data?.length, {
        timeout: 45_000,
      })
      .toBe(9)
    expect((await admin().from('profiles').select('name').eq('id', id).single()).data?.name).toBe('Bia Nova')
  } finally {
    await deleteByEmail(email)
  }
})

test('"Esqueci a senha": link por e-mail, nova senha e entrar com ela', async ({ page }) => {
  const acc = await createAccount('Caio Esquece')
  try {
    await page.goto('/entrar')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await page.getByRole('button', { name: 'Esqueci a senha' }).click()
    await page.getByRole('textbox', { name: 'E-mail' }).fill(acc.email)
    await page.getByRole('button', { name: 'Enviar link' }).click()
    await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible()

    await page.goto(await resetLink(acc.email))
    await expect(page.getByRole('heading', { name: 'Crie uma nova senha' })).toBeVisible()
    await page.getByLabel('Nova senha').fill('novasenha42')
    await page.getByLabel('Confirme a senha').fill('novasenha42')
    await page.getByRole('button', { name: 'Salvar e entrar' }).click()
    // Sem ficha ainda: depois de entrar, o app pede a primeira ficha
    await expect(page.getByRole('heading', { name: 'Monte sua ficha' })).toBeVisible()

    const { error } = await acc.db.auth.signInWithPassword({ email: acc.email, password: 'novasenha42' })
    expect(error).toBeNull()
  } finally {
    await admin().auth.admin.deleteUser(acc.userId)
  }
})

test.describe('aviso de instalar', () => {
  test.describe('no navegador comum', () => {
    test.use({ installed: false })
    test('aparece com "Instalar" e "Agora não"; "Agora não" fecha', async ({ page }) => {
      await page.goto('/entrar')
      const sheet = page.getByRole('dialog', { name: 'Adicione o Kata à tela inicial' })
      await expect(sheet).toBeVisible()
      await sheet.getByRole('button', { name: 'Agora não' }).click()
      await expect(sheet).toHaveCount(0)
      await page.reload()
      await expect(page.getByRole('dialog', { name: 'Adicione o Kata à tela inicial' })).toBeVisible()
    })
  })

  test('não aparece com o app instalado', async ({ page }) => {
    await page.goto('/entrar')
    await expect(page.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
    await page.waitForTimeout(500)
    await expect(page.getByRole('dialog', { name: 'Adicione o Kata à tela inicial' })).toHaveCount(0)
  })
})

test('"Montar do zero" abre o treino A vazio com a dica de adicionar exercícios', async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@kata.test`
  try {
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Seu nome' }).fill('Duda Zero')
    await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
    await page.getByLabel('Senha').fill('segredo123')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByRole('button', { name: /Montar do zero/ }).click()
    await expect(page.getByRole('heading', { name: 'Treino A' })).toBeVisible()
    await expect(page.getByText('Nenhum exercício ainda.')).toBeVisible()
    const tip = page.getByRole('dialog', { name: 'Dica' })
    await expect(tip).toContainText('Comece adicionando os exercícios deste treino.')
    await tip.getByRole('button', { name: 'Próxima' }).click()
    await tip.getByRole('button', { name: 'Entendi' }).click()
    await expect(tip).toHaveCount(0)
  } finally {
    await deleteByEmail(email)
  }
})
