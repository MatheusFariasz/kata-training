// Pessoal (US9, FR-049 a FR-051): conta, ajustes aplicados na hora e as ações da conta.
// Um ajuste que não salvou continua na tela (FR-056) até a pessoa tentar de novo.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { useDb } from '../../app/DbContext'
import { beltOf, rankOf } from '../../core/belts'
import { localDate } from '../../core/ficha'
import { clock } from '../../core/rest'
import type { Profile, Theme } from '../../core/types'
import type { KataDb } from '../../data/db'
import { getProfile, REST_MAX, REST_MIN, REST_WARM_MAX, resetTips, updateProfile, type ProfilePatch } from '../../data/repos/profile'
import { useLiveQuery } from '../../data/useLiveQuery'
import { Button } from '../../ui/Button'
import { ErrorState } from '../../ui/ErrorState'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { setTheme } from '../../ui/theme'
import { toast } from '../../ui/Toast'
import { Coach } from '../dicas/Coach'
import { exportCsv } from './exportData'
import { ProfileSheet } from './ProfileSheet'
import './pessoal.css'

const STEP = 15
const THEMES: [Theme, string][] = [
  ['system', 'Sistema'],
  ['light', 'Claro'],
  ['dark', 'Escuro'],
]

interface MeView {
  profile: Profile
  sessions: number
  belt: string
}

async function loadMe(db: KataDb): Promise<MeView | null> {
  const profile = await getProfile(db)
  if (!profile) return null
  const done = await db.sessions.filter((s) => s.status === 'done' && !s.deletedAt).toArray()
  return { profile, sessions: done.length, belt: beltOf(rankOf(done, localDate()).points).name }
}

type Settings = Pick<Profile, 'restS' | 'restWarmS' | 'vibration' | 'sound' | 'quotes' | 'theme'>

function Stepper({ label, sub, value, min, max, onChange }: { label: string; sub?: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="set">
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <div className="mini">
        <button type="button" aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - STEP))}>
          −
        </button>
        <span className="n">{clock(value)}</span>
        <button type="button" aria-label={`Aumentar ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + STEP))}>
          +
        </button>
      </div>
    </div>
  )
}

function Toggle({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="set">
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <button type="button" className="sw" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  )
}

export function PessoalPage() {
  const db = useDb()
  const auth = useAuth()
  const navigate = useNavigate()
  const { email } = useSyncExternalStore(auth.store.subscribe, auth.store.getState)
  const live = useLiveQuery(() => loadMe(db), [db])
  const [draft, setDraft] = useState<Partial<Settings>>({})
  const [sheet, setSheet] = useState<'profile' | 'logout' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const current = live.status === 'ok' ? live.data?.profile : undefined

  // O ajuste sai da tela quando o banco já tem o mesmo valor (gravou); se falhou, continua.
  useEffect(() => {
    if (!current) return
    setDraft((d) => {
      const keys = (Object.keys(d) as (keyof Settings)[]).filter((k) => d[k] !== current[k])
      return keys.length === Object.keys(d).length ? d : Object.fromEntries(keys.map((k) => [k, d[k]]))
    })
  }, [current])

  const head = (
    <div className="ptop">
      <div>
        <h1>Pessoal</h1>
        <small>Conta e ajustes</small>
      </div>
    </div>
  )
  if (live.status === 'loading' || (live.status === 'ok' && !live.data)) return <div className="page me-page" aria-busy="true">{head}</div>
  if (live.status === 'error')
    return (
      <div className="page me-page">
        {head}
        <ErrorState onRetry={live.retry} />
      </div>
    )

  const { profile, sessions, belt } = live.data!
  const s: Settings = { ...profile, ...draft }

  /** Mostra na hora; grava; se gravou, a tela volta a seguir o banco. */
  function change(patch: Partial<Settings>) {
    setDraft((d) => ({ ...d, ...patch }))
    if (patch.theme) setTheme(patch.theme)
    void save(() => updateProfile(db, patch as ProfilePatch))
  }

  async function reviewTips() {
    if (await save(() => resetTips(db))) {
      toast.show({ text: 'As dicas voltam a aparecer em cada tela' })
      navigate('/')
    }
  }

  async function doExport() {
    setBusy(true)
    try {
      await exportCsv(db)
    } catch {
      toast.show({ text: 'Não foi possível exportar. Tente novamente.', kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setSheet(null)
    await auth.signOut()
    navigate('/entrar', { replace: true })
  }

  async function deleteAccount() {
    setBusy(true)
    try {
      await auth.deleteAccount()
      setSheet(null)
      toast.show({ text: 'Conta excluída' })
      navigate('/entrar', { replace: true })
    } catch {
      toast.show({ text: 'Não foi possível excluir a conta. Confira a internet e tente de novo.', kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const treinos = `${sessions} ${sessions === 1 ? 'treino' : 'treinos'}`

  return (
    <div className="page me-page">
      {head}
      <div className="card acct" data-tip="conta">
        <span className="av" aria-hidden="true">
          {(profile.name || 'V')[0].toUpperCase()}
        </span>
        <div className="who">
          <b>{profile.name}</b>
          <span className="mu small">
            {email ?? 'sem e-mail'}
            <br />
            Faixa {belt.toLowerCase()} · {treinos}
          </span>
        </div>
        <button type="button" className="link" onClick={() => setSheet('profile')}>
          Editar
        </button>
      </div>

      <div className="card setc">
        <Stepper label="Descanso entre séries" sub="Começa sozinho após cada série" value={s.restS} min={REST_MIN} max={REST_MAX} onChange={(restS) => change({ restS })} />
        <Stepper label="Descanso após aquecimento" value={s.restWarmS} min={0} max={REST_WARM_MAX} onChange={(restWarmS) => change({ restWarmS })} />
        <Toggle label="Vibração" sub="Ao registrar e no fim do descanso" on={s.vibration} onChange={(vibration) => change({ vibration })} />
        <Toggle label="Sons tradicionais" sub="Madeira ao registrar, taiko no recorde, sino no fim do descanso" on={s.sound} onChange={(sound) => change({ sound })} />
        <Toggle label="Frases na tela inicial" on={s.quotes} onChange={(quotes) => change({ quotes })} />
        <div className="set">
          <span>Tema</span>
          <div className="tseg" role="group" aria-label="Tema">
            {THEMES.map(([t, label]) => (
              <button key={t} type="button" aria-pressed={s.theme === t} onClick={() => change({ theme: t })}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card setc">
        <button type="button" className="mrow" onClick={() => void reviewTips()}>
          Rever as dicas do app <span>›</span>
        </button>
        <button type="button" className="mrow" disabled={busy} onClick={() => void doExport()}>
          Exportar meus dados <span>CSV</span>
        </button>
        <button type="button" className="mrow" onClick={() => setSheet('logout')}>
          Sair da conta <span>›</span>
        </button>
        <button type="button" className="mrow red" onClick={() => setSheet('delete')}>
          Excluir conta
        </button>
      </div>

      {sheet === 'profile' && <ProfileSheet profile={profile} email={email} onClose={() => setSheet(null)} />}
      <Sheet open={sheet === 'logout'} title="Sair da conta?" onClose={() => setSheet(null)}>
        <p className="mu">Seus dados continuam salvos na conta. Para ver de novo, é só entrar.</p>
        <Button onClick={() => void logout()}>Sair</Button>
        <Button variant="ghost" onClick={() => setSheet(null)}>
          Cancelar
        </Button>
      </Sheet>
      <Sheet open={sheet === 'delete'} title="Excluir sua conta?" onClose={() => !busy && setSheet(null)}>
        <p className="mu">Isso apaga para sempre suas fichas, {treinos}, recordes e a sua faixa. Não dá para desfazer.</p>
        <Button variant="danger" disabled={busy} onClick={() => void deleteAccount()}>
          Excluir para sempre
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setSheet(null)}>
          Cancelar
        </Button>
      </Sheet>
      <Coach screen="me" />
    </div>
  )
}
