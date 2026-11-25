/// <reference lib="webworker" />
// Service worker do Kata (vite-plugin-pwa, modo injectManifest).
// Por enquanto só faz o cache do app; push e clique na notificação entram na fase 12.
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
