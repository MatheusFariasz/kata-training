// Regra da função delete-account, sem dependências: o index liga ao Supabase e os testes a um falso.

export interface Deps {
  /** Id do usuário dono do token, ou null se o token não vale. */
  userIdFromJwt(jwt: string): Promise<string | null>
  /** Apaga o usuário; as tabelas apagam em cascata. */
  deleteUser(id: string): Promise<void>
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } })

export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { error: 'method' })

  const jwt = /^Bearer (.+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]
  const userId = jwt ? await deps.userIdFromJwt(jwt).catch(() => null) : null
  if (!userId) return json(401, { error: 'unauthorized' })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'confirm' })
  }
  if (!body || typeof body !== 'object' || (body as { confirm?: unknown }).confirm !== 'EXCLUIR') return json(400, { error: 'confirm' })

  try {
    await deps.deleteUser(userId)
  } catch {
    return json(500, { error: 'delete' })
  }
  return json(200, { deleted: true })
}
