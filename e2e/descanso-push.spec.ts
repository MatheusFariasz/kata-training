// FR-028a até o banco: com o aviso permitido, começar o descanso grava o alarme pendente e pular o
// cancela. O serviço de push do navegador é simulado (o Chromium de teste não fala com ele); a entrega
// do push no celular é conferida à mão (T145).
import { expect, test } from './support/setup'

const FAKE_SUB = {
  endpoint: `https://push.teste/${crypto.randomUUID()}`,
  keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' },
}

test('descanso agenda o aviso na nuvem e pular cancela', async ({ page, browserName, account, seeded }) => {
  test.skip(browserName === 'webkit', 'O WebKit do Playwright não tem PushManager')
  void seeded
  await page.addInitScript((sub) => {
    const fake = { toJSON: () => sub, endpoint: sub.endpoint }
    // O Chromium sem janela nega notificação e não tem serviço de push: permissão e registro simulados.
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' })
    const reg = { pushManager: { getSubscription: async () => fake, subscribe: async () => fake } }
    Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(reg) })
  }, FAKE_SUB)

  await page.goto('/')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await page.getByRole('button', { name: /Supino reto/ }).click()
  await expect
    .poll(async () => (await account.db.from('push_subscriptions').select('endpoint')).data?.map((r) => r.endpoint))
    .toEqual([FAKE_SUB.endpoint])

  await page.getByRole('button', { name: 'Feito' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await expect
    .poll(async () => (await account.db.from('rest_alarms').select('status, exercise_name')).data)
    .toEqual([{ status: 'pending', exercise_name: 'Supino reto' }])
  const alarm = (await account.db.from('rest_alarms').select('fire_at').single()).data!
  const left = Date.parse(alarm.fire_at) - Date.now()
  expect(left).toBeGreaterThan(80_000)
  expect(left).toBeLessThanOrEqual(90_000)

  await page.getByRole('button', { name: 'Pular' }).click()
  await expect.poll(async () => (await account.db.from('rest_alarms').select('status')).data).toEqual([{ status: 'canceled' }])
})
