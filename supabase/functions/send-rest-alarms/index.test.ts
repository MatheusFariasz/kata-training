// send-rest-alarms (contracts/edge-functions.md). Quais alarmes vencem e a marca `sent` ficam no SQL
// (claim_rest_alarms, testado em supabase/tests/cron.test.sql); aqui, a regra da função em volta dele.
import { deepStrictEqual as assertEquals } from 'node:assert/strict'
import { handle, type Deps, type DueAlarm, type PushError } from './handler.ts'

const SECRET = 'segredo-do-cron'

const sub = (id: string) => ({ id, endpoint: `https://push.example/${id}`, p256dh: 'p', auth: 'a' })
const alarm = (id: string, subId: string, exerciseName = 'Supino reto'): DueAlarm => ({ id, exerciseName, subscription: sub(subId) })

function fake(due: DueAlarm[], fail: Record<string, number> = {}) {
  const sent: { endpoint: string; payload: unknown }[] = []
  const removed: string[] = []
  let claims = 0
  const deps: Deps = {
    cronSecret: SECRET,
    claimDue(limit) {
      claims++
      return Promise.resolve(due.splice(0, limit))
    },
    sendPush(s, payload) {
      const code = fail[s.id]
      if (code) return Promise.reject(Object.assign(new Error('push'), { statusCode: code }) satisfies PushError)
      sent.push({ endpoint: s.endpoint, payload: JSON.parse(payload) })
      return Promise.resolve()
    },
    deleteSubscription(id) {
      removed.push(id)
      return Promise.resolve()
    },
  }
  return { deps, sent, removed, claims: () => claims }
}

const call = (auth?: string) =>
  new Request('http://local/send-rest-alarms', { method: 'POST', headers: auth ? { authorization: auth } : {} })

Deno.test('segredo errado ou ausente: 401 e não pega alarme nenhum', async () => {
  const f = fake([alarm('a1', 's1')])
  for (const auth of [undefined, 'Bearer outro', SECRET]) {
    const res = await handle(call(auth), f.deps)
    assertEquals(res.status, 401)
  }
  assertEquals(f.claims(), 0)
  assertEquals(f.sent, [])
})

Deno.test('envia um push por alarme vencido com o conteúdo do contrato', async () => {
  const f = fake([alarm('a1', 's1', 'Supino reto'), alarm('a2', 's2', 'Agachamento')])
  const res = await handle(call(`Bearer ${SECRET}`), f.deps)
  assertEquals(res.status, 200)
  assertEquals(await res.json(), { sent: 2, failed: 0 })
  assertEquals(f.sent, [
    { endpoint: 'https://push.example/s1', payload: { type: 'rest-end', title: 'Descanso acabou', body: 'Próxima série de Supino reto', url: '/treino' } },
    { endpoint: 'https://push.example/s2', payload: { type: 'rest-end', title: 'Descanso acabou', body: 'Próxima série de Agachamento', url: '/treino' } },
  ])
})

Deno.test('pega no máximo 100 por chamada', async () => {
  const due = Array.from({ length: 130 }, (_, i) => alarm(`a${i}`, `s${i}`))
  const f = fake(due)
  const res = await handle(call(`Bearer ${SECRET}`), f.deps)
  assertEquals(await res.json(), { sent: 100, failed: 0 })
  assertEquals(due.length, 30)
})

Deno.test('inscrição que não existe mais (404/410) é apagada; outro erro só conta como falha', async () => {
  const f = fake([alarm('a1', 's1'), alarm('a2', 's2'), alarm('a3', 's3'), alarm('a4', 's4')], { s1: 410, s2: 404, s3: 500 })
  const res = await handle(call(`Bearer ${SECRET}`), f.deps)
  assertEquals(await res.json(), { sent: 1, failed: 3 })
  assertEquals(f.removed, ['s1', 's2'])
})

Deno.test('sem alarme vencido: 200 com zero', async () => {
  const f = fake([])
  const res = await handle(call(`Bearer ${SECRET}`), f.deps)
  assertEquals(await res.json(), { sent: 0, failed: 0 })
})

Deno.test('aviso de teste diz que é um teste e abre Pessoal', async () => {
  const f = fake([{ ...alarm('a1', 's1'), kind: 'test' }])
  await handle(call(`Bearer ${SECRET}`), f.deps)
  assertEquals(f.sent[0].payload, { type: 'test', title: 'Aviso de teste', body: 'Tudo certo: o fim do descanso vai chegar assim.', url: '/pessoal' })
})
