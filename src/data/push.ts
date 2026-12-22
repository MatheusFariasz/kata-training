// Aviso do fim do descanso com o celular bloqueado (FR-028a, research R5).
// O app pede permissão no primeiro treino, salva a inscrição de push na conta e, a cada descanso, grava
// em `rest_alarms` a hora do fim; a nuvem manda o push. Tudo aqui é extra: sem permissão, sem rede ou com
// erro, não faz nada e o descanso na tela continua valendo.

import { supabasePushBackend } from './supabase'

export interface PushBackend {
  /** Salva a inscrição deste navegador na conta; devolve o id que ficou. */
  saveSubscription(row: { id: string; endpoint: string; p256dh: string; auth: string; userAgent: string | null }): Promise<string>
  insertAlarm(row: { id: string; subscriptionId: string; fireAt: string; exerciseName: string; kind?: 'test' }): Promise<void>
  /** Cancela só se ainda estiver pendente. */
  cancelAlarm(id: string): Promise<void>
  /** Cancela tudo o que estiver pendente para este navegador. */
  cancelPending(subscriptionId: string): Promise<void>
}

/** Estado do aviso neste aparelho (Feature 2, FR-001). */
export type PushStatus = 'on' | 'off' | 'blocked' | 'install' | 'unsupported'

export interface PushEnv {
  vapidKey: string | undefined
  /** Navegador com push (no iPhone, só com o app na tela inicial). */
  supported(): boolean
  permission(): NotificationPermission
  requestPermission(): Promise<NotificationPermission>
  subscribe(vapidKey: string): Promise<{ endpoint: string; p256dh: string; auth: string }>
  online(): boolean
  userAgent(): string | null
  /** iPhone com o Kata aberto no navegador: só avisa depois de ir para a Tela de Início. */
  needsInstall(): boolean
}

const ASKED = 'kata-push-asked'
const OFF = 'kata-push-off'
/** Dá tempo de bloquear a tela; com o job de 5 s, o teste chega em menos de 15 s. */
const TEST_DELAY_MS = 3000

export function createPush(backend: PushBackend, env: PushEnv, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
  let subscriptionId: string | null = null
  let readyFor: string | null = null
  let alarmId: string | null = null
  // Agendar e cancelar rodam em fila: pular logo depois de registrar nunca deixa um alarme para trás.
  let queue: Promise<void> = Promise.resolve()
  const inOrder = (fn: () => Promise<void>): Promise<void> => (queue = queue.then(fn, fn))

  async function cancelNow(): Promise<void> {
    const id = alarmId
    alarmId = null
    if (!id || !env.online()) return
    await backend.cancelAlarm(id).catch(() => undefined)
  }

  const usable = () => !!env.vapidKey && env.supported()
  const granted = () => usable() && env.permission() === 'granted'
  // Sem armazenamento, a marca vale só até fechar o app.
  const memory = new Set<string>()
  const flag = (key: string) => {
    try {
      return memory.has(key) || storage?.getItem(key) === '1'
    } catch {
      return memory.has(key)
    }
  }
  const setFlag = (key: string, on: boolean) => {
    if (on) memory.add(key)
    else memory.delete(key)
    try {
      if (on) storage?.setItem(key, '1')
      else storage?.removeItem(key)
    } catch {
      // fica só na memória
    }
  }
  const asked = () => flag(ASKED)
  const markAsked = () => setFlag(ASKED, true)
  const wanted = () => granted() && !flag(OFF)

  /** Com permissão, garante a inscrição salva para esta conta (uma vez por conta aberta). */
  async function ready(userId: string): Promise<void> {
    if (!granted() || !env.online()) return
    if (readyFor === userId && subscriptionId) return
    try {
      const sub = await env.subscribe(env.vapidKey!)
      subscriptionId = await backend.saveSubscription({ id: crypto.randomUUID(), ...sub, userAgent: env.userAgent() })
      readyFor = userId
    } catch {
      subscriptionId = null
    }
  }

  return {
    status(): PushStatus {
      if (!usable()) return env.needsInstall() ? 'install' : 'unsupported'
      if (env.permission() === 'denied') return 'blocked'
      return wanted() ? 'on' : 'off'
    },

    /** Desliga só neste aparelho e cancela o que estiver agendado nele (FR-005). */
    disable(): Promise<void> {
      setFlag(OFF, true)
      return inOrder(async () => {
        alarmId = null
        if (!subscriptionId && readyFor) await ready(readyFor)
        if (subscriptionId && env.online()) await backend.cancelPending(subscriptionId).catch(() => undefined)
      })
    },

    /** Aviso de teste pelo mesmo caminho do descanso (FR-004). */
    async sendTest(userId: string): Promise<'sent' | 'offline' | 'failed'> {
      if (!env.online()) return 'offline'
      await ready(userId)
      if (!subscriptionId) return 'failed'
      try {
        const fireAt = new Date(Date.now() + TEST_DELAY_MS).toISOString()
        await backend.insertAlarm({ id: crypto.randomUUID(), subscriptionId, fireAt, exerciseName: 'Teste', kind: 'test' })
        return 'sent'
      } catch {
        return 'failed'
      }
    },

    /** Mostrar a explicação e o pedido? Só uma vez, e só onde o push funciona. */
    shouldAsk(): boolean {
      return usable() && env.permission() === 'default' && !asked()
    },

    decline(): void {
      markAsked()
    },

    /** "Permitir avisos": pede ao navegador e, se deixou, salva a inscrição. */
    async enable(userId: string): Promise<boolean> {
      markAsked()
      if (!usable()) return false
      try {
        if ((await env.requestPermission()) !== 'granted') return false
      } catch {
        return false
      }
      setFlag(OFF, false)
      await ready(userId)
      return true
    },

    ready,

    /** Começou um descanso: agenda o aviso (e cancela o anterior, se houver). */
    schedule(fireAt: Date, exerciseName: string | Promise<string>): Promise<void> {
      return inOrder(async () => {
        await cancelNow()
        if (!wanted() || !env.online()) return
        if (!subscriptionId && readyFor) await ready(readyFor)
        if (!subscriptionId) return
        const id = crypto.randomUUID()
        try {
          await backend.insertAlarm({ id, subscriptionId, fireAt: fireAt.toISOString(), exerciseName: await exerciseName })
          alarmId = id
        } catch {
          alarmId = null
        }
      })
    },

    /** Registrou, pulou ou o descanso acabou com o app na frente: o aviso não precisa chegar. */
    cancel(): Promise<void> {
      return inOrder(cancelNow)
    },
  }
}

export type Push = ReturnType<typeof createPush>

/** Chave pública VAPID (base64url) no formato que o PushManager pede. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

const SW_WAIT_MS = 5000

/** O navegador de verdade. */
export const browserPushEnv: PushEnv = {
  vapidKey: import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined,
  supported: () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  permission: () => Notification.permission,
  requestPermission: () => Notification.requestPermission(),
  async subscribe(vapidKey) {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('sem service worker')), SW_WAIT_MS)),
    ])
    const sub =
      (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) }))
    const json = sub.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) throw new Error('inscrição incompleta')
    return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }
  },
  online: () => navigator.onLine,
  userAgent: () => navigator.userAgent || null,
  needsInstall: () =>
    (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
    (navigator as Navigator & { standalone?: boolean }).standalone !== true,
}

let instance: Push | null = null

/** O aviso do app (navegador e Supabase de verdade). */
export function appPush(): Push {
  if (instance) return instance
  let storage: Storage | null = null
  try {
    storage = localStorage
  } catch {
    // Navegador sem armazenamento.
  }
  instance = createPush(supabasePushBackend(), browserPushEnv, storage)
  return instance
}
