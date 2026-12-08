// Aba Fichas (US4): ficha em uso, grade de treinos e "Suas fichas".
import { useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { fichaLine } from '../../core/ficha'
import { letterOf, MAX_TREINOS, type Ficha } from '../../core/types'
import { activateFicha, copyActiveFicha, createFicha, FICHA_NAME_MAX, renameFicha } from '../../data/repos/fichas'
import { addTreino } from '../../data/repos/treinos'
import { useLiveQuery } from '../../data/useLiveQuery'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { TagSeal } from '../../ui/TagSeal'
import { treinoColorVar } from '../../ui/theme'
import { toast } from '../../ui/Toast'
import { Coach } from '../dicas/Coach'
import { FichasSheet } from './FichasSheet'
import { NameSheet } from './NameSheet'
import { loadFichas } from './queries'
import './fichas.css'

type Open = null | { kind: 'fichas' } | { kind: 'name'; ficha: Ficha; title: string }

export function FichasPage() {
  const db = useDb()
  const navigate = useNavigate()
  const live = useLiveQuery(() => loadFichas(db), [db])
  const [open, setOpen] = useState<Open>(null)

  if (live.status === 'loading') return <div className="page" aria-busy="true" />
  if (live.status === 'error')
    return (
      <div className="page">
        <Header />
        <ErrorState onRetry={live.retry} />
      </div>
    )

  const { fichas, active, treinoCount, cards } = live.data
  const guardadas = fichas.length - (active ? 1 : 0)
  const close = () => setOpen(null)

  const newTreino = () => {
    if (!active) return
    void save(async () => {
      const t = await addTreino(db, db.userId, active.id)
      navigate(`/fichas/${t.id}`, { state: { isNew: true } })
    })
  }

  return (
    <div className="page">
      <Header />
      {active && (
        <button type="button" className="card fsel" data-tip="ficha" onClick={() => setOpen({ kind: 'fichas' })}>
          <span>
            <span className="lbl">Em uso</span>
            <b>{active.name}</b>
            <span className="mu">{fichaLine(active.startedOn, cards.length, guardadas)}</span>
          </span>
          <span className="link">Trocar ou criar ›</span>
        </button>
      )}
      <div className="tgrid grow">
        {cards.map(({ treino, exercises }, idx) => {
          const letter = letterOf(treino.position)
          const names = exercises.slice(0, 2).map((e) => e.name).join(', ') + (exercises.length > 2 ? '…' : '')
          const count = `${exercises.length} ${exercises.length === 1 ? 'exercício' : 'exercícios'}`
          return (
            <button
              key={treino.id}
              type="button"
              className="tcard"
              data-tip={idx === 0 ? 'treino' : undefined}
              style={{ '--tc': treinoColorVar(treino.color) } as CSSProperties}
              aria-label={`Treino ${letter}: ${treino.name}, ${count}${names ? `, ${names}` : ''}`}
              onClick={() => navigate(`/fichas/${treino.id}`)}
            >
              {/* Na ordem de leitura do rótulo (WCAG 2.5.3); o CSS põe a contagem no canto. */}
              <TagSeal letter={letter} color={treino.color} small />{' '}
              <b>{treino.name}</b>{' '}
              <span className="mu cnt">{count}</span>{' '}
              <span className="mu">{names}</span>
            </button>
          )
        })}
        {cards.length < MAX_TREINOS && (
          <button type="button" className="tcard add" onClick={newTreino}>
            + Novo treino
          </button>
        )}
      </div>
      <p className="mu note">Mudar um peso durante o treino não altera a ficha. Fichas antigas ficam guardadas.</p>
      <Coach screen="ficha" />

      {open?.kind === 'fichas' && (
        <FichasSheet
          fichas={fichas}
          treinoCount={treinoCount}
          onClose={close}
          onRename={(f) => setOpen({ kind: 'name', ficha: f, title: 'Nome da ficha' })}
          onActivate={(f) =>
            void save(
              () => activateFicha(db, f.id),
              () => {
                close()
                toast.show({ text: `Ficha “${f.name}” ativa` })
              },
            )
          }
          onCopy={() =>
            void save(async () => {
              const f = await copyActiveFicha(db, db.userId)
              setOpen({ kind: 'name', ficha: f, title: 'Nome da nova ficha' })
            })
          }
          onNew={() =>
            void save(async () => {
              const f = await createFicha(db, db.userId)
              setOpen({ kind: 'name', ficha: f, title: 'Nome da nova ficha' })
            })
          }
        />
      )}
      {open?.kind === 'name' && (
        <NameSheet
          title={open.title}
          value={open.ficha.name}
          max={FICHA_NAME_MAX}
          onClose={close}
          onSave={(name) => save(() => renameFicha(db, open.ficha.id, name))}
        />
      )}
    </div>
  )
}

function Header() {
  return (
    <div className="ptop">
      <div>
        <h1>Fichas</h1>
        <small>Os treinos que você repete</small>
      </div>
    </div>
  )
}
