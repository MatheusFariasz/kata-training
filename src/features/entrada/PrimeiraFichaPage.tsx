// "Monte sua ficha" (FR-002): obrigatória antes das abas. Do zero cria o treino A vazio e abre o
// detalhe dele (com a dica de adicionar exercícios); "Ficha pronta" faz 3 perguntas.
import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import { setAfterFirstFicha } from '../../app/guards'
import { createFicha } from '../../data/repos/fichas'
import { listTreinos } from '../../data/repos/treinos'
import { save } from '../../ui/save'
import { resetRespostas } from './respostas'
import './entrada.css'

export function PrimeiraFichaPage() {
  const db = useDb()
  const navigate = useNavigate()
  const guard = useContext(GuardContext)
  const [goTo, setGoTo] = useState<string | null>(null)

  // As abas só liberam quando a guarda vê a ficha no banco.
  useEffect(() => {
    if (goTo && guard.hasFicha) navigate(goTo, { replace: true })
  }, [goTo, guard.hasFicha, navigate])

  const doZero = () =>
    void save(async () => {
      const f = await db.transaction('rw', [db.fichas, db.treinos, db.fichaExercises, db.sessions, db.outbox], async () => {
        const nova = await createFicha(db, db.userId, 'Minha ficha', 'Treino A')
        const [a] = await listTreinos(db, nova.id)
        setAfterFirstFicha(`/fichas/${a.id}`)
        return a
      })
      setGoTo(`/fichas/${f.id}`)
    })

  return (
    <div className="page onb">
      <div className="onb-top">
        <span className="lbl">Último passo</span>
        <h1>Monte sua ficha</h1>
        <span className="mu">O app funciona a partir da sua ficha. Escolha como começar:</span>
      </div>
      <div className="grow onb-list">
        <button type="button" className="ocard" onClick={doZero}>
          <b>Montar do zero</b>
          <small>Você digita os treinos e os exercícios. Bom para quem já tem ficha do professor.</small>
        </button>
        <button
          type="button"
          className="ocard"
          onClick={() => {
            resetRespostas()
            navigate('/primeira-ficha/perguntas/1')
          }}
        >
          <b>Ficha pronta</b>
          <small>Responda 3 perguntas e o app monta uma ficha para você. Dá para mudar tudo depois.</small>
        </button>
        <button type="button" className="ocard" disabled>
          <b>Foto da ficha de papel</b>
          <small>Em breve: o app lê a foto e preenche sozinho.</small>
        </button>
      </div>
    </div>
  )
}
