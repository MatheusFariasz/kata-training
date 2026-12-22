// Regra da função send-rest-alarms, sem dependências: o index liga ao banco e ao web-push.

export const MAX_PER_CALL = 100

export interface Subscription {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

export interface DueAlarm {
  id: string
  exerciseName: string
  /** Ausente = descanso. */
  kind?: 'rest' | 'test'
  subscription: Subscription
}

/** Erro do serviço de push; 404 e 410 dizem que a inscrição não existe mais. */
export interface PushError extends Error {
  statusCode?: number
}

export interface Deps {
  cronSecret: string
  /** Pega os alarmes pendentes vencidos e já os marca como `sent` (uma chamada nunca repete a outra). */
  claimDue(limit: number): Promise<DueAlarm[]>
  sendPush(sub: Subscription, payload: string): Promise<void>
  deleteSubscription(id: string): Promise<void>
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

/** Comparação em tempo constante, para o segredo não vazar pelo tempo de resposta. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const payloadOf = (a: DueAlarm) =>
  a.kind === 'test'
    ? { type: 'test', title: 'Aviso de teste', body: 'Tudo certo: o fim do descanso vai chegar assim.', url: '/pessoal' }
    : { type: 'rest-end', title: 'Descanso acabou', body: `Próxima série de ${a.exerciseName}`, url: '/treino' }

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const token = /^Bearer (.+)$/i.exec(req.headers.get('authorization') ?? '')?.[1] ?? ''
  if (!deps.cronSecret || !same(token, deps.cronSecret)) return json(401, { error: 'unauthorized' })

  const due = await deps.claimDue(MAX_PER_CALL)
  let sent = 0
  let failed = 0
  await Promise.all(
    due.map(async (a) => {
      const payload = JSON.stringify(payloadOf(a))
      try {
        await deps.sendPush(a.subscription, payload)
        sent++
      } catch (e) {
        failed++
        const code = (e as PushError).statusCode
        if (code === 404 || code === 410) await deps.deleteSubscription(a.subscription.id).catch(() => undefined)
      }
    }),
  )
  return json(200, { sent, failed })
}
