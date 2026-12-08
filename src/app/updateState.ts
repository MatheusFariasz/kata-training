// Atualização do app (T139): o service worker novo espera; o app avisa "Nova versão: toque para
// atualizar" fora do treino e só troca quando a pessoa toca. Também é aqui que o service worker é
// registrado (cache para abrir sem internet e o aviso do descanso).
import { create } from 'zustand'

/** O que o registro do vite-plugin-pwa entrega (`registerSW` de virtual:pwa-register). */
export type RegisterSW = (options: {
  immediate?: boolean
  onNeedRefresh?: () => void
  onRegisteredSW?: (url: string, reg: ServiceWorkerRegistration | undefined) => void
}) => (reloadPage?: boolean) => Promise<void>

/** Procura versão nova de hora em hora com o app aberto (além de cada abertura). */
const CHECK_EVERY_MS = 60 * 60 * 1000

export const useUpdate = create<{ ready: boolean; apply: (() => Promise<void>) | null }>(() => ({ ready: false, apply: null }))

export function startUpdates(register: RegisterSW): void {
  const update = register({
    immediate: true,
    onNeedRefresh: () => useUpdate.setState({ ready: true }),
    onRegisteredSW: (_url, reg) => {
      if (reg) setInterval(() => void reg.update().catch(() => undefined), CHECK_EVERY_MS)
    },
  })
  useUpdate.setState({ apply: () => update(true) })
}
