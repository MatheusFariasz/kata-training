// US4 de ponta a ponta: a ficha semeada na nuvem chega ao celular; criar treino, adicionar
// exercício pela busca e por nome próprio, editar a regra, trocar de ficha e voltar.
// As mudanças sobem para a nuvem pela sincronização.
import { expect, test } from './support/setup'

test('montar e manter as fichas', async ({ page, account, seeded }) => {
  // O fluxo é longo e espera a sincronização: com os testes em paralelo, 30 s fica apertado.
  test.setTimeout(60_000)
  await page.goto('/')
  await page.getByRole('link', { name: 'Fichas' }).click()

  const emUso = page.getByRole('button', { name: /^Em uso/ })
  await expect(emUso).toContainText('Hipertrofia')
  await expect(emUso).toContainText('3 treinos · 0 guardadas')

  // Novo treino D com nome e cor
  await page.getByRole('button', { name: '+ Novo treino' }).click()
  const novo = page.getByRole('dialog', { name: 'Novo treino D' })
  await novo.getByRole('textbox', { name: 'Nome do treino' }).fill('Ombros')
  await novo.getByRole('button', { name: 'Ocre' }).click()
  await novo.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('heading', { name: 'Ombros' })).toBeVisible()

  // Exercício da biblioteca
  await page.getByRole('button', { name: '+ Adicionar exercício' }).click()
  await page.getByRole('textbox', { name: 'Buscar exercício' }).fill('desenvolvimento')
  await page.getByRole('dialog').getByRole('button').first().click()
  await expect(page.getByText('Adicionado à ficha')).toBeVisible()

  // Exercício próprio
  await page.getByRole('button', { name: '+ Adicionar exercício' }).click()
  await page.getByRole('textbox', { name: 'Buscar exercício' }).fill('Elevação do meu jeito')
  await page.getByRole('button', { name: /Criar “Elevação do meu jeito”/ }).click()
  const proprio = page.getByRole('button', { name: /Elevação do meu jeito/ })
  await expect(proprio).toContainText('3 × 8–12')

  // Editar a regra
  await proprio.click()
  const edit = page.getByRole('dialog', { name: 'Editar exercício' })
  await edit.getByRole('button', { name: 'Mais repetições no máximo' }).click()
  await edit.getByRole('button', { name: '+5 kg' }).click()
  await expect(edit).toContainText('Faça 3 séries de 8 a 13 reps.')
  await edit.getByRole('button', { name: 'Salvar' }).click()
  await expect(proprio).toContainText('3 × 8–13')

  // Trocar de ficha (nova) e voltar
  await page.getByRole('button', { name: 'Voltar às fichas' }).click()
  await expect(page.getByRole('button', { name: 'Treino D: Ombros, 2 exercícios' })).toBeVisible()
  await emUso.click()
  await page.getByRole('button', { name: 'Nova' }).click()
  await page.getByRole('textbox', { name: 'Nome da nova ficha' }).fill('Força')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(emUso).toContainText('Força')
  await expect(emUso).toContainText('1 treino · 1 guardada')

  await emUso.click()
  await page.getByRole('button', { name: /Hipertrofia.*toque para usar/ }).click()
  await expect(emUso).toContainText('Hipertrofia')
  await expect(emUso).toContainText('4 treinos · 1 guardada')

  // Tudo chegou na nuvem
  await expect
    .poll(async () => {
      const { data } = await account.db.from('fichas').select('name, is_active').order('name')
      return data
    }, { timeout: 45_000 })
    .toEqual([
      { name: 'Força', is_active: false },
      { name: 'Hipertrofia', is_active: true },
    ])
  await expect
    .poll(async () => {
      const { data } = await account.db
        .from('ficha_exercises')
        .select('name, rep_max, load_step, exercise_ref, treinos!inner(ficha_id)')
        .eq('treinos.ficha_id', seeded.fichaId)
        .like('exercise_ref', 'custom:%')
      return data?.map(({ name, rep_max, load_step }) => ({ name, rep_max, load_step }))
    }, { timeout: 45_000 })
    .toEqual([{ name: 'Elevação do meu jeito', rep_max: 13, load_step: 5 }])
})
