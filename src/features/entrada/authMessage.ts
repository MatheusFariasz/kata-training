// Mensagens dos erros do login em português, no tom formal do app.

/** Sem rede (ou servidor fora do ar): a tela mostra "Sem conexão" com "Tentar novamente". */
export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true
  const m = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e)
  const name = (e as { name?: string })?.name ?? ''
  return /fetch|network|load failed/i.test(m) || name === 'AuthRetryableFetchError'
}

export function authMessage(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e).toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Este e-mail já tem conta. Toque em Entrar.'
  if (m.includes('email not confirmed')) return 'Confirme o seu e-mail pelo link que enviamos.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Aguarde um pouco e tente novamente.'
  if (m.includes('should be different')) return 'A nova senha precisa ser diferente da anterior.'
  return 'Não foi possível concluir. Tente novamente.'
}

export const validEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())
export const PASSWORD_MIN = 8
