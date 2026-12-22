// Instalação do app (FR-057): aberto pelo ícone (standalone) nunca vê o aviso; no navegador, o aviso
// aparece a cada carregamento da página. "Agora não" vale só até a próxima abertura (fica na memória).

export type InstallPlatform = 'android' | 'ios-safari' | 'ios-other' | 'other'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let dismissed = false
let installed = false
let steps = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())

/** Chamado uma vez no início: guarda o pedido de instalação do Android para o botão "Instalar". */
export function watchInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferred = null
    notify()
  })
}

/** O passo a passo, aberto pelo aviso ou por Pessoal (Feature 2, FR-003). */
export const stepsOpen = (): boolean => steps
export function openInstallSteps(): void {
  steps = true
  notify()
}

export const subscribeInstall = (fn: () => void): (() => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function isStandalone(): boolean {
  const mm = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
  return mm || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function platform(ua = navigator.userAgent, touchMac = navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)): InstallPlatform {
  if (deferred) return 'android'
  const ios = /iPhone|iPad|iPod/.test(ua) || touchMac
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios-safari'
  return 'other'
}

/** Mostrar o aviso agora? Nunca instalado, nunca no treino, e só até tocar em "Agora não". */
export const shouldOffer = (path: string): boolean => !installed && !dismissed && !isStandalone() && !path.startsWith('/treino')

export function dismissInstall(): void {
  dismissed = true
  steps = false
  notify()
}

/** Android: abre a instalação do navegador. Devolve false se não houver pedido guardado. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  deferred = null
  await e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') installed = true
  dismissed = true
  notify()
  return true
}

/** Só para testes: volta ao estado de uma página recém-carregada. */
export function resetInstallState(): void {
  deferred = null
  dismissed = false
  installed = false
  steps = false
  notify()
}

/** Só para testes: simula o pedido de instalação do Android. */
export function fakeInstallPrompt(e: BeforeInstallPromptEvent): void {
  deferred = e
  notify()
}
