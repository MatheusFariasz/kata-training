// Cenário comum dos testes de ponta a ponta (T041), sempre no Supabase local:
// cria uma pessoa pela API de admin, entra (sessão posta no navegador antes do app abrir),
// semeia uma ficha de exemplo na nuvem e apaga tudo no fim (o cascade leva as linhas).
import { test as base, expect, type Page } from '@playwright/test'
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const secret = process.env.SUPABASE_SECRET_KEY

if (!url || !publishable || !secret) {
  throw new Error('Rode `supabase start` e crie .env.test.local com VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY e SUPABASE_SECRET_KEY')
}
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  throw new Error('Os testes de ponta a ponta só rodam contra o Supabase local')
}

/** Chave em que o supabase-js guarda a sessão: sb-<primeira parte do host>-auth-token. */
const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

export interface Seeded {
  fichaId: string
  /** Treinos A, B e C na ordem. */
  treinoIds: string[]
}

export interface Account {
  userId: string
  email: string
  name: string
  /** Cliente da pessoa (respeita RLS), para semear e conferir dados na nuvem. */
  db: SupabaseClient
  session: Session
}

const ALL_TIPS = ['ficha', 'fdet', 'home', 'prog', 'hist', 'me', 'ex']

export const admin = () => createClient(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } })

/** Cria a pessoa pela API de admin (e-mail já confirmado) e entra com ela fora do navegador. */
export async function createAccount(name: string, password = `Senha-${crypto.randomUUID()}`): Promise<Account & { password: string }> {
  const email = `e2e-${crypto.randomUUID()}@kata.test`
  const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } })
  if (error || !data.user) throw error ?? new Error('Usuário não criado')
  const db = createClient(url!, publishable!, { auth: { persistSession: false, autoRefreshToken: false } })
  const signIn = await db.auth.signInWithPassword({ email, password })
  if (signIn.error || !signIn.data.session) throw signIn.error ?? new Error('Sem sessão')
  // Os fluxos testam as telas, não as dicas: a conta de teste já viu todas.
  await db.from('profiles').update({ tips_seen: ALL_TIPS }).eq('id', data.user.id).throwOnError()
  return { userId: data.user.id, email, name, db, session: signIn.data.session, password }
}

/** Ficha "Hipertrofia" em uso com A (Supino reto, Tríceps corda), B (Puxada frente) e C (vazio). */
export async function seedFicha(acc: Account): Promise<Seeded> {
  const { data: ficha, error } = await acc.db
    .from('fichas')
    .insert({ id: crypto.randomUUID(), name: 'Hipertrofia', started_on: '2026-11-01', is_active: true })
    .select('id')
    .single()
  if (error) throw error
  const treinos = [
    { position: 0, name: 'Peito e tríceps', color: 'anil' },
    { position: 1, name: 'Costas e bíceps', color: 'vermelhao' },
    { position: 2, name: 'Pernas', color: 'pinheiro' },
  ]
  const { data: ts, error: e2 } = await acc.db
    .from('treinos')
    .insert(treinos.map((t) => ({ ...t, id: crypto.randomUUID(), ficha_id: ficha.id })))
    .select('id, position')
  if (e2) throw e2
  const ids = ts.sort((a, b) => a.position - b.position).map((t) => t.id as string)
  const ex = (treinoId: string, position: number, ref: string, name: string) => ({
    id: crypto.randomUUID(), treino_id: treinoId, position, exercise_ref: ref, name, sets: 3, rep_min: 8, rep_max: 12, load_step: 2.5,
  })
  const { error: e3 } = await acc.db.from('ficha_exercises').insert([
    ex(ids[0], 0, 'lib:supino-reto', 'Supino reto'),
    ex(ids[0], 1, 'lib:triceps-corda', 'Tríceps corda'),
    ex(ids[1], 0, 'lib:puxada-frente', 'Puxada frente'),
  ])
  if (e3) throw e3
  return { fichaId: ficha.id as string, treinoIds: ids }
}

/** Põe a sessão no navegador antes do app abrir: o app já começa com a conta aberta. */
export async function signInBrowser(page: Page, acc: Account): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value)
    },
    [storageKey, JSON.stringify(acc.session)] as const,
  )
}

/** Apaga as contas de teste com este e-mail (as criadas pela tela, sem id conhecido). */
export async function deleteByEmail(email: string): Promise<void> {
  const { data } = await admin().auth.admin.listUsers({ perPage: 1000 })
  for (const u of data.users.filter((x) => x.email === email)) await admin().auth.admin.deleteUser(u.id)
}

/** Simula o app aberto pelo ícone da tela inicial (sem o aviso de instalar). */
const STANDALONE = () => {
  const real = window.matchMedia.bind(window)
  window.matchMedia = (q: string) =>
    q.includes('display-mode: standalone') ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q)
}

export const test = base.extend<{ account: Account; seeded: Seeded; installed: boolean }>({
  installed: [true, { option: true }],
  page: async ({ page, installed }, provide) => {
    if (installed) await page.addInitScript(STANDALONE)
    await provide(page)
  },
  account: async ({ page }, provide) => {
    const acc = await createAccount('Ana Teste')
    await signInBrowser(page, acc)
    await provide(acc)
    await admin().auth.admin.deleteUser(acc.userId)
  },
  seeded: async ({ account }, provide) => {
    await provide(await seedFicha(account))
  },
})

export { expect }
