// Aviso "Adicione o Kata à tela inicial" (FR-057, US5 cenários 8 e 9).
import { useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Logo } from '../ui/Logo'
import { Sheet } from '../ui/Sheet'
import { dismissInstall, platform, promptInstall, shouldOffer, subscribeInstall } from './installState'

let version = 0
const subscribe = (fn: () => void) =>
  subscribeInstall(() => {
    version++
    fn()
  })

export function InstallPrompt() {
  const { pathname } = useLocation()
  useSyncExternalStore(subscribe, () => version)
  const [steps, setSteps] = useState(false)

  if (steps) {
    const ios = platform()
    return (
      <Sheet open title="Adicione o Kata à tela inicial" onClose={() => (setSteps(false), dismissInstall())}>
        {ios === 'other' ? (
          <p className="mu">
            Abra o menu do navegador (⋮ ou ⋯) e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.
          </p>
        ) : (
          <>
            <div className="mu">No iPhone é assim, pelo Safari:</div>
            <ol className="isteps">
              <li>
                Toque em <b>Compartilhar</b>{' '}
                <svg viewBox="0 0 24 24" role="img" aria-label="ícone Compartilhar">
                  <path d="M12 3v12M7 8l5-5 5 5" />
                  <path d="M5 12v8h14v-8" />
                </svg>{' '}
                na barra do Safari
              </li>
              <li>
                Role e toque em <b>Adicionar à Tela de Início</b>
              </li>
              <li>
                Toque em <b>Adicionar</b>
              </li>
            </ol>
            {ios === 'ios-other' && (
              <div className="mu" style={{ fontSize: 12 }}>
                Usando outro navegador no iPhone? Abra o Kata no Safari para instalar.
              </div>
            )}
          </>
        )}
        <Button onClick={() => (setSteps(false), dismissInstall())}>Entendi</Button>
      </Sheet>
    )
  }

  if (!shouldOffer(pathname)) return null
  return (
    <Sheet open title="Adicione o Kata à tela inicial" onClose={dismissInstall}>
      <div className="row">
        <span className="ilogo" aria-hidden="true">
          <Logo size={56} />
        </span>
        <div className="mu" style={{ fontSize: 13 }}>
          Abre em tela cheia, funciona sem internet e avisa quando o descanso terminar.
        </div>
      </div>
      <Button
        onClick={async () => {
          if (!(await promptInstall())) setSteps(true)
        }}
      >
        Instalar
      </Button>
      <Button variant="ghost" onClick={dismissInstall}>
        Agora não
      </Button>
    </Sheet>
  )
}
