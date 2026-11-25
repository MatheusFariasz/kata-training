// "Ficha pronta": 3 perguntas em passos com voltar (FR-003). A última resposta monta a ficha.
import { useContext, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { GuardContext } from '../../app/GuardContext'
import { setAfterFirstFicha } from '../../app/guards'
import { DIAS, EXPERIENCIAS, fichaPronta, OBJETIVOS, type Respostas } from '../../core/fichaPronta'
import { LETTERS } from '../../core/types'
import { createFichaPronta } from '../../data/repos/fichas'
import { save } from '../../ui/save'
import { toast } from '../../ui/Toast'
import { useRespostas } from './respostas'
import './entrada.css'

interface Pergunta {
  key: keyof Respostas
  title: string
  options: { value: string | number; label: string; sub?: string }[]
}

const PERGUNTAS: Pergunta[] = [
  {
    key: 'dias',
    title: 'Quantos dias por semana você treina?',
    options: DIAS.map((d) => ({ value: d, label: `${d} dias`, sub: `Treinos ${LETTERS.slice(0, d).split('').join(', ')}` })),
  },
  { key: 'objetivo', title: 'Qual é o seu objetivo?', options: OBJETIVOS.map((o) => ({ value: o, label: o })) },
  { key: 'experiencia', title: 'Há quanto tempo você treina?', options: EXPERIENCIAS.map((o) => ({ value: o, label: o })) },
]

const ADVANCE_MS = 200

export function PerguntasPage() {
  const db = useDb()
  const navigate = useNavigate()
  const guard = useContext(GuardContext)
  const { n = '1' } = useParams()
  const i = Number(n) - 1
  const respostas = useRespostas()
  const [created, setCreated] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (created && guard.hasFicha) navigate('/fichas', { replace: true })
  }, [created, guard.hasFicha, navigate])

  const q = PERGUNTAS[i]
  if (!q) return <Navigate to="/primeira-ficha" replace />
  // Entrou direto numa pergunta sem responder as anteriores
  if (PERGUNTAS.slice(0, i).some((p) => respostas[p.key] === undefined)) return <Navigate to="/primeira-ficha/perguntas/1" replace />

  const answer = (value: string | number) => {
    useRespostas.setState({ [q.key]: value })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (i < PERGUNTAS.length - 1) return navigate(`/primeira-ficha/perguntas/${i + 2}`)
      const r = useRespostas.getState() as Respostas
      void save(async () => {
        setAfterFirstFicha('/fichas')
        await createFichaPronta(db, db.userId, fichaPronta(r))
        toast.show({ text: 'Ficha pronta criada. Ajuste o que quiser.' })
        setCreated(true)
      })
    }, ADVANCE_MS)
  }

  return (
    <div className="page onb">
      <div className="row sp">
        <button type="button" className="back" aria-label="Voltar" onClick={() => navigate(i ? `/primeira-ficha/perguntas/${i}` : '/primeira-ficha')}>
          ‹
        </button>
        <div className="qdots" aria-hidden="true">
          {PERGUNTAS.map((_, j) => (
            <i key={j} className={j <= i ? 'on' : undefined} />
          ))}
        </div>
        <span style={{ width: 48 }} />
      </div>
      <span className="lbl">
        Pergunta {i + 1} de {PERGUNTAS.length}
      </span>
      <h1>{q.title}</h1>
      <div className="grow onb-list">
        {q.options.map((o) => (
          <button key={o.value} type="button" className="ocard" aria-pressed={respostas[q.key] === o.value} onClick={() => answer(o.value)}>
            <b>{o.label}</b>
            {o.sub && <small>{o.sub}</small>}
          </button>
        ))}
      </div>
    </div>
  )
}
