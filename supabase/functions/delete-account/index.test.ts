// delete-account (contracts/edge-functions.md): sem JWT 401, confirmação errada 400, sucesso apaga o usuário.
import { deepStrictEqual as assertEquals } from 'node:assert/strict'
import { handle, type Deps } from './handler.ts'

const USER = '11111111-1111-1111-1111-111111111111'

function fake(valid = 'token-bom') {
  const deleted: string[] = []
  const deps: Deps = {
    userIdFromJwt: (jwt) => Promise.resolve(jwt === valid ? USER : null),
    deleteUser: (id) => {
      deleted.push(id)
      return Promise.resolve()
    },
  }
  return { deps, deleted }
}

const req = (body: unknown, auth?: string) =>
  new Request('http://local/delete-account', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
    body: JSON.stringify(body),
  })

Deno.test('sem JWT: 401 e não apaga', async () => {
  const { deps, deleted } = fake()
  const res = await handle(req({ confirm: 'EXCLUIR' }), deps)
  assertEquals(res.status, 401)
  assertEquals(deleted, [])
})

Deno.test('JWT inválido: 401 e não apaga', async () => {
  const { deps, deleted } = fake()
  const res = await handle(req({ confirm: 'EXCLUIR' }, 'Bearer outro'), deps)
  assertEquals(res.status, 401)
  assertEquals(deleted, [])
})

Deno.test('confirmação errada: 400 e não apaga', async () => {
  const { deps, deleted } = fake()
  for (const body of [{ confirm: 'excluir' }, {}, 'EXCLUIR']) {
    const res = await handle(req(body, 'Bearer token-bom'), deps)
    assertEquals(res.status, 400)
  }
  assertEquals(deleted, [])
})

Deno.test('corpo que não é JSON: 400', async () => {
  const { deps } = fake()
  const res = await handle(new Request('http://local', { method: 'POST', headers: { authorization: 'Bearer token-bom' }, body: '{' }), deps)
  assertEquals(res.status, 400)
})

Deno.test('sucesso: apaga o próprio usuário e devolve { deleted: true }', async () => {
  const { deps, deleted } = fake()
  const res = await handle(req({ confirm: 'EXCLUIR' }, 'Bearer token-bom'), deps)
  assertEquals(res.status, 200)
  assertEquals(await res.json(), { deleted: true })
  assertEquals(deleted, [USER])
  assertEquals(res.headers.get('access-control-allow-origin'), '*')
})

Deno.test('OPTIONS responde ao navegador (CORS) sem apagar', async () => {
  const { deps, deleted } = fake()
  const res = await handle(new Request('http://local', { method: 'OPTIONS' }), deps)
  assertEquals(res.status, 204)
  assertEquals(deleted, [])
})
