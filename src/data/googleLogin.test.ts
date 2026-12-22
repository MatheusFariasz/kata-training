import { beforeEach, describe, expect, it } from 'vitest'
import { googleAuthUrl, takeGoogleReturn } from './googleLogin'

const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')

const start = async () => new URL(await googleAuthUrl('cliente-1', 'https://kata.teste')).searchParams

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})

describe('ida ao Google', () => {
  it('pede só o comprovante de identidade e volta para a raiz do app', async () => {
    const url = new URL(await googleAuthUrl('cliente-1', 'https://kata.teste'))
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'cliente-1',
      redirect_uri: 'https://kata.teste/',
      response_type: 'id_token',
      scope: 'openid email profile',
    })
  })
})

describe('volta do Google', () => {
  it('com o mesmo state: entrega o comprovante e o nonce original, e limpa o endereço', async () => {
    const p = await start()
    history.replaceState(null, '', `/#id_token=abc.def.ghi&state=${p.get('state')}`)
    const r = takeGoogleReturn()
    expect(r).toMatchObject({ kind: 'token', idToken: 'abc.def.ghi' })
    if (r?.kind !== 'token') throw new Error('sem token')
    // O Google recebe o hash; o Supabase recebe o original e confere os dois.
    expect(await sha256(r.nonce)).toBe(p.get('nonce'))
    expect(location.hash).toBe('')
  })

  it('state diferente ou sem pedido: recusa e limpa o endereço', async () => {
    await start()
    history.replaceState(null, '', '/#id_token=abc&state=outro')
    expect(takeGoogleReturn()).toEqual({ kind: 'failed' })
    expect(location.hash).toBe('')
    history.replaceState(null, '', '/#id_token=abc&state=outro')
    expect(takeGoogleReturn()).toEqual({ kind: 'failed' })
  })

  it('o mesmo pedido não vale duas vezes', async () => {
    const hash = `/#id_token=abc&state=${(await start()).get('state')}`
    history.replaceState(null, '', hash)
    expect(takeGoogleReturn()?.kind).toBe('token')
    history.replaceState(null, '', hash)
    expect(takeGoogleReturn()).toEqual({ kind: 'failed' })
  })

  it('a pessoa desistiu: cancelado; outro erro do Google: falhou', async () => {
    history.replaceState(null, '', `/#error=access_denied&state=${(await start()).get('state')}`)
    expect(takeGoogleReturn()).toEqual({ kind: 'canceled' })
    history.replaceState(null, '', `/#error=server_error&state=${(await start()).get('state')}`)
    expect(takeGoogleReturn()).toEqual({ kind: 'failed' })
  })

  it('não mexe nos links do Supabase nem em endereço comum', () => {
    for (const path of ['/', '/#access_token=x&refresh_token=y', '/#error=access_denied&error_code=otp_expired', '/?code=123']) {
      history.replaceState(null, '', path)
      expect(takeGoogleReturn()).toBeNull()
      expect(location.pathname + location.search + location.hash).toBe(path)
    }
  })
})
