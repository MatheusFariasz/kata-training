// "Avisar no fim do descanso" (Feature 2, US1): estado deste aparelho, ligar, desligar e testar.
import { useEffect, useState } from 'react'
import { useDb } from '../../app/DbContext'
import { openInstallSteps, platform } from '../../app/installState'
import { appPush, browserPushEnv, type Push, type PushStatus } from '../../data/push'
import { Toggle } from '../../ui/Setting'
import { toast } from '../../ui/Toast'

const LABEL = 'Avisar no fim do descanso'
const isIphone = () => platform().startsWith('ios')

const TEST_TEXT = {
  sent: 'Aviso de teste a caminho. Bloqueie o celular e espere até 15 segundos.',
  offline: 'O aviso de teste precisa de internet. Conecte e tente de novo.',
  failed: 'Não foi possível enviar o aviso de teste. Tente de novo.',
}

const defaultPush = (): Push | null => (browserPushEnv.vapidKey ? appPush() : null)

export function RestNotice({ push = defaultPush(), onInstall = openInstallSteps }: { push?: Push | null; onInstall?: () => void }) {
  const db = useDb()
  const read = (): PushStatus => push?.status() ?? 'unsupported'
  const [status, setStatus] = useState(read)
  const [busy, setBusy] = useState(false)

  // A permissão pode mudar nos ajustes do celular com o app aberto atrás.
  useEffect(() => {
    const check = () => setStatus(push?.status() ?? 'unsupported')
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [push])

  if (status === 'on' || status === 'off')
    return (
      <>
        <Toggle
          label={LABEL}
          sub="Notificação neste celular, mesmo com a tela bloqueada"
          on={status === 'on'}
          onChange={(on) => {
            // Direto no toque: o iPhone só mostra o pedido de permissão assim.
            const done = on ? push!.enable(db.userId) : push!.disable()
            if (!on) setStatus('off')
            void Promise.resolve(done).then(() => setStatus(read()))
          }}
        />
        {status === 'on' && (
          <button
            type="button"
            className="mrow"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              const r = await push!.sendTest(db.userId)
              setBusy(false)
              toast.show({ text: TEST_TEXT[r], durationMs: 8000 })
            }}
          >
            Enviar aviso de teste
          </button>
        )}
      </>
    )

  return (
    <div className="set notice">
      <span>
        {LABEL}
        <b>{status === 'blocked' ? 'Bloqueado no celular' : status === 'install' ? 'Precisa instalar o app' : 'Indisponível neste navegador'}</b>
        <small>
          {status === 'blocked'
            ? isIphone()
              ? 'Para liberar: Ajustes › Notificações › Kata › Permitir Notificações.'
              : 'Para liberar: segure o ícone do Kata › Informações do app › Notificações › Permitir. No navegador, toque no cadeado ao lado do endereço.'
            : status === 'install'
              ? 'No iPhone, o aviso só chega com o Kata na Tela de Início.'
              : 'O descanso continua contando na tela.'}
        </small>
      </span>
      {status === 'install' && (
        <button type="button" className="link" onClick={onInstall}>
          Como instalar
        </button>
      )}
    </div>
  )
}
