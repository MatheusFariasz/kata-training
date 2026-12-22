// Confirmação de "Apagar treino" (Feature 2, FR-028): diz o que se perde, inclusive a faixa.
import { useDb } from '../../app/DbContext'
import { beltTitle } from '../../core/belts'
import { deleteImpact } from '../../core/editSession'
import { localDate } from '../../core/ficha'
import type { Session } from '../../core/types'
import { shortDate } from '../../core/week'
import { deleteSession } from '../../data/repos/editSession'
import { sessionLogs } from '../../data/repos/setLogs'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { toast } from '../../ui/Toast'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function DeleteSessionSheet({ session, note, onDeleted, onClose }: { session: Session; note?: string; onDeleted: () => void; onClose: () => void }) {
  const db = useDb()
  const live = useLiveQuery(async () => {
    const logs = await sessionLogs(db, session.id)
    return { sets: logs.filter((l) => !l.isWarmup).length, ...deleteImpact(await db.sessions.toArray(), logs, session.id, localDate()) }
  }, [db, session.id])
  const i = live.status === 'ok' ? live.data : null
  return (
    <Sheet open title="Apagar este treino?" onClose={onClose}>
      {note && <p>{note}</p>}
      <p>
        {session.letter} · {session.treinoName}, {shortDate(session.localDate)}
        {i && `: ${count(i.sets, 'série', 'séries')}${i.records ? ` e ${count(i.records, 'recorde', 'recordes')}` : ''}`}. Não dá para desfazer.
      </p>
      {i?.belt && <p className="warnbox">Sua faixa volta para {beltTitle(i.belt).replace('Faixa ', '')}.</p>}
      <Button
        variant="danger"
        disabled={!i}
        onClick={() =>
          void save(
            () => deleteSession(db, session.id),
            () => {
              onDeleted()
              toast.show({ text: 'Treino apagado' })
            },
          )
        }
      >
        Apagar para sempre
      </Button>
      <Button variant="ghost" onClick={onClose}>
        Cancelar
      </Button>
    </Sheet>
  )
}
