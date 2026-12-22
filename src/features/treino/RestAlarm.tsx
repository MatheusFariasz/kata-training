// Liga o descanso ao aviso com o celular bloqueado (FR-028a). No primeiro treino, explica e pede a
// permissão; depois, cada descanso agenda o aviso e registrar, pular ou o fim com o app na frente cancela.
import { useEffect, useState } from 'react'
import { useDb } from '../../app/DbContext'
import { appPush, browserPushEnv, type Push } from '../../data/push'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'
import { toast } from '../../ui/Toast'
import { workoutStore } from './workoutStore'

/** Só existe onde o push funciona (no iPhone, com o app na tela inicial) e com a chave configurada. */
const defaultPush = (): Push | null => (browserPushEnv.vapidKey && browserPushEnv.supported() ? appPush() : null)

export function RestAlarm({ push = defaultPush() }: { push?: Push | null }) {
  const db = useDb()
  const [ask, setAsk] = useState(() => push?.shouldAsk() ?? false)

  useEffect(() => {
    if (push) void push.ready(db.userId)
  }, [db, push])

  useEffect(() => {
    if (!push) return
    return workoutStore.subscribe((s, prev) => {
      if (s.rest === prev.rest) return
      if (s.rest) {
        const exerciseId = s.exerciseId
        const name = (exerciseId ? db.fichaExercises.get(exerciseId) : Promise.resolve(undefined)).then((fe) => fe?.name ?? 'exercício')
        void push.schedule(new Date(s.rest.endsAt), name)
      } else if (document.visibilityState === 'visible') {
        // Com o app em segundo plano, o fim natural do descanso deixa o aviso chegar.
        void push.cancel()
      }
    })
  }, [db, push])

  if (!push) return null
  const decline = () => {
    push.decline()
    setAsk(false)
    toast.show({ text: 'Tudo bem. Para ligar depois: Pessoal › Avisar no fim do descanso', durationMs: 6000 })
  }
  return (
    <Sheet
      open={ask}
      title="Avisar quando o descanso acabar?"
      onClose={decline}
    >
      <p className="mu">Com o celular bloqueado ou em outro app, o Kata avisa no fim de cada descanso. Você pode desligar quando quiser em Pessoal.</p>
      <Button
        onClick={() => {
          setAsk(false)
          void push.enable(db.userId)
        }}
      >
        Permitir avisos
      </Button>
      <Button
        variant="ghost"
        onClick={decline}
      >
        Agora não
      </Button>
    </Sheet>
  )
}
