// Login com Google recebido pelo próprio app (research R4): a tela do Google mostra o endereço do Kata,
// e não o do Supabase. O app pede só o comprovante de identidade (id_token), que o Supabase confere.
// `state` prova que a volta é de um pedido deste aparelho; `nonce` prende o comprovante a esse pedido.

const PENDING = 'kata-google-login'

export type GoogleReturn = { kind: 'token'; idToken: string; nonce: string } | { kind: 'canceled' } | { kind: 'failed' }

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)))

/** Guarda o pedido neste aparelho e devolve o endereço da tela de login do Google. */
export async function googleAuthUrl(clientId: string, origin: string): Promise<string> {
  const state = random()
  const nonce = random()
  const hashed = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))))
  localStorage.setItem(PENDING, JSON.stringify({ state, nonce }))
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/`,
    response_type: 'id_token',
    scope: 'openid email profile',
    state,
    nonce: hashed,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`
}

function takePending(): { state: string; nonce: string } | null {
  try {
    const raw = localStorage.getItem(PENDING)
    localStorage.removeItem(PENDING)
    return raw ? (JSON.parse(raw) as { state: string; nonce: string }) : null
  } catch {
    return null
  }
}

/**
 * Lê a volta do Google no endereço e a apaga de lá. `null` quando o endereço não é uma volta do Google.
 * Precisa rodar antes de criar o cliente do Supabase, que também lê o endereço ao iniciar.
 */
export function takeGoogleReturn(): GoogleReturn | null {
  const p = new URLSearchParams(location.hash.slice(1))
  const idToken = p.get('id_token')
  const error = p.get('error')
  // Os links do Supabase (access_token, error_code) não trazem `state` no fragmento.
  if (!p.has('state') || p.has('access_token') || !(idToken || error)) return null
  history.replaceState(history.state, '', location.pathname + location.search)
  const pending = takePending()
  if (!pending || pending.state !== p.get('state')) return { kind: 'failed' }
  if (idToken) return { kind: 'token', idToken, nonce: pending.nonce }
  return { kind: error === 'access_denied' ? 'canceled' : 'failed' }
}
