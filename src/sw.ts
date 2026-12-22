/// <reference lib="webworker" />
// Service worker do Kata (vite-plugin-pwa, modo injectManifest).
// Faz o cache do app e mostra o aviso do fim do descanso (FR-028a, contracts/edge-functions.md).
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// Qualquer rota do app abre o index.html do cache, inclusive sem internet.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

// A atualização só é aplicada quando o app pede (nunca no meio de um treino).
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})

interface RestPush {
  type: 'rest-end' | 'test'
  title: string
  body: string
  url: string
}

// Sempre mostra a notificação: o Safari cancela a inscrição de quem recebe push sem mostrar nada.
self.addEventListener('push', (event) => {
  let data: RestPush | null = null
  try {
    data = event.data?.json() as RestPush
  } catch {
    data = null
  }
  const title = data?.title ?? 'Descanso acabou'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data?.body ?? 'Hora da próxima série',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: data?.type ?? 'rest-end',
      data: { url: `${data?.url ?? '/treino'}?from=aviso` },
    }),
  )
})

// Tocar no aviso volta ao app aberto (no exercício em que a pessoa estava) ou abre o treino.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string } | null)?.url ?? '/treino?from=aviso'
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const app = open.find((c) => new URL(c.url).origin === self.location.origin)
      if (app) {
        await app.focus()
        // Já na tela do aviso, ela continua onde estava; fora do treino, vai ao último exercício.
        const target = new URL(url, self.location.origin).pathname
        const here = new URL(app.url).pathname
        if (!here.startsWith(target) && !here.startsWith('/treino')) await app.navigate(url).catch(() => undefined)
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})
