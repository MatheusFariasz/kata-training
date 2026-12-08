// FR-007, SC-001 e SC-002 num celular pequeno (360×640): nenhuma tela principal rola (só Progresso e
// Pessoal), todo alvo de toque tem 44 px, cada tela fica a até 3 toques de uma aba e registrar custa pouco.
import type { Locator, Page } from '@playwright/test'
import { expect, test } from './support/setup'

test.use({ viewport: { width: 360, height: 640 } })

/** Elementos que rolam e alvos menores que 44 px na tela atual. */
async function measure(page: Page) {
  await page.waitForTimeout(400) // animações de entrada
  return page.evaluate(() => {
    const scrolls = [...document.querySelectorAll<HTMLElement>('*')]
      .filter((e) => e.scrollHeight > e.clientHeight + 1 && (/(auto|scroll)/.test(getComputedStyle(e).overflowY) || e === document.scrollingElement))
      .map((e) => `${e.tagName.toLowerCase()}.${e.className} ${e.scrollHeight}/${e.clientHeight}`)
    const small = [...document.querySelectorAll<HTMLElement>('button, a, input, select, textarea, [role=switch]')]
      .map((e) => [e, e.getBoundingClientRect()] as const)
      .filter(([, b]) => b.width > 0 && b.height > 0 && (b.width < 44 || b.height < 44))
      .map(([e, b]) => `"${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}" ${Math.round(b.width)}×${Math.round(b.height)}`)
    return { scrolls, small }
  })
}

async function noScrollAndBigTargets(page: Page, label: string) {
  const m = await measure(page)
  expect.soft(m.scrolls, `${label} não rola`).toEqual([])
  expect.soft(m.small, `${label}: alvos de 44 px`).toEqual([])
}

test('telas principais cabem em 360×640 e os alvos têm 44 px', async ({ page, seeded }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Começar treino' })).toBeVisible()
  await noScrollAndBigTargets(page, 'Início')

  await page.goto('/fichas')
  await expect(page.getByRole('button', { name: /^Treino A/ })).toBeVisible()
  await noScrollAndBigTargets(page, 'Fichas')

  await page.goto(`/fichas/${seeded.treinoIds[0]}`)
  await expect(page.getByText('Supino reto')).toBeVisible()
  await noScrollAndBigTargets(page, 'Detalhe do treino')

  // Agosto de 2026 começa num sábado: calendário com 6 semanas, o pior caso.
  for (const mes of ['/historico', '/historico/2026-08']) {
    await page.goto(mes)
    await expect(page.getByRole('group', { name: /^Calendário/ })).toBeVisible()
    await noScrollAndBigTargets(page, `Histórico ${mes}`)
  }

  // Progresso e Pessoal podem rolar (FR-007), mas os alvos valem igual.
  for (const [path, name] of [['/progresso', 'Progresso'], ['/pessoal', 'Pessoal']]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
    expect.soft((await measure(page)).small, `${name}: alvos de 44 px`).toEqual([])
  }

  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await expect(page.getByRole('heading', { name: 'Treino A' })).toBeVisible()
  await noScrollAndBigTargets(page, 'Lista do treino')

  await page.getByRole('button', { name: /Supino reto/ }).click()
  await expect(page.getByText('Série 1 de 3')).toBeVisible()
  await noScrollAndBigTargets(page, 'Exercício')

  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await noScrollAndBigTargets(page, 'Exercício no descanso')

  await page.goto('/treino/resumo')
  await expect(page.getByRole('heading', { name: 'Treino concluído' })).toBeVisible()
  await noScrollAndBigTargets(page, 'Resumo')
})

test('do Início à primeira série em 3 toques; série prevista em 1 toque (SC-001, SC-002)', async ({ page, seeded }) => {
  void seeded
  await page.clock.install()
  await page.goto('/')
  let taps = 0
  const tap = async (l: Locator) => {
    taps++
    await l.click()
  }
  await tap(page.getByRole('button', { name: 'Começar treino' }))
  await tap(page.getByRole('button', { name: /Supino reto/ }))
  await tap(page.getByRole('button', { name: 'Feito' }))
  await expect(page.getByText(/^Série 1 registrada/)).toBeVisible()
  expect(taps).toBe(3)

  // Depois do descanso, a série seguinte vem com a meta pronta: um toque.
  await page.clock.fastForward('01:31')
  await expect(page.getByRole('timer')).toHaveCount(0)
  taps = 0
  await tap(page.getByRole('button', { name: 'Feito' }))
  await expect(page.getByText(/^Série 2 registrada/)).toBeVisible()
  expect(taps).toBe(1)
})

test('cada tela a até 3 toques de uma aba (4 no fluxo de concluir)', async ({ page, seeded }) => {
  void seeded
  const reach = async (steps: Locator[], arrived: () => Promise<void>, max = 3) => {
    for (const s of steps) await s.click()
    await arrived()
    expect(steps.length).toBeLessThanOrEqual(max)
  }
  const tab = (name: string) => page.getByRole('navigation', { name: 'Seções' }).getByRole('link', { name })

  await page.goto('/')
  await reach([tab('Fichas'), page.getByRole('button', { name: /^Treino B/ })], () => expect(page).toHaveURL(/\/fichas\/[\w-]+$/))
  await reach([tab('Histórico'), page.getByRole('button', { name: 'Mês anterior' })], () => expect(page).toHaveURL(/\/historico\/\d{4}-\d{2}$/))
  await reach([tab('Progresso')], () => expect(page).toHaveURL(/\/progresso$/))
  await reach([tab('Pessoal')], () => expect(page).toHaveURL(/\/pessoal$/))
  await reach([tab('Início'), page.getByRole('button', { name: 'Começar treino' })], () => expect(page).toHaveURL(/\/treino$/))
  await page.goto('/')
  await reach(
    [tab('Início'), page.getByRole('button', { name: /Retomar treino|Começar treino/ }), page.getByRole('button', { name: /Supino reto/ })],
    () => expect(page).toHaveURL(/\/treino\/[\w-]+$/),
  )
  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByText(/^Série 1 registrada/)).toBeVisible()
  await page.goto('/')
  await reach(
    [
      page.getByRole('button', { name: /Retomar treino/ }),
      page.getByRole('button', { name: 'Finalizar treino' }),
      page.getByRole('button', { name: 'Finalizar mesmo assim' }),
    ],
    () => expect(page).toHaveURL(/\/treino\/resumo$/),
    4,
  )
})
