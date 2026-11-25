// Guardas das rotas (contracts/routes.md). Função pura: dado o estado, para onde ir (ou null = fica).

export interface GuardState {
  status: 'loading' | 'signedOut' | 'signedIn'
  /** null enquanto o banco local ainda não respondeu. */
  hasFicha: boolean | null
  inProgress: boolean | null
}

const isOpenRoute = (p: string) => p === '/entrar' || p === '/nova-senha'
const isFirstFicha = (p: string) => p === '/primeira-ficha' || p.startsWith('/primeira-ficha/')
const isWorkout = (p: string) => p === '/treino' || p.startsWith('/treino/')

export type GuardResult = { wait: true } | { to: string } | { ok: true }

/**
 * Para onde ir quando a primeira ficha acaba de ser criada: a ficha pronta abre Fichas; do zero abre
 * o detalhe do treino A. As telas da primeira ficha marcam isto antes de gravar.
 */
let afterFirstFicha = '/'
export const setAfterFirstFicha = (path: string): void => {
  afterFirstFicha = path
}

export function guard(path: string, s: GuardState): GuardResult {
  if (s.status === 'loading') return { wait: true }
  if (s.status === 'signedOut') return isOpenRoute(path) ? { ok: true } : { to: '/entrar' }
  if (path === '/nova-senha') return { ok: true }
  if (path === '/entrar') return { to: '/' }
  if (s.hasFicha === null) return { wait: true }
  if (!s.hasFicha) return isFirstFicha(path) ? { ok: true } : { to: '/primeira-ficha' }
  if (isFirstFicha(path)) return { to: afterFirstFicha }
  if (isWorkout(path)) {
    if (s.inProgress === null) return { wait: true }
    // O resumo cuida de si: logo depois de salvar ele continua na tela enquanto a onda cobre.
    if (!s.inProgress && path !== '/treino/resumo') return { to: '/' }
  }
  return { ok: true }
}

/** As abas somem no treino (FR-006) e nas telas de entrada. */
export const showsTabs = (path: string): boolean => !isWorkout(path) && !isOpenRoute(path) && !isFirstFicha(path)
