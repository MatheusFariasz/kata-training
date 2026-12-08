// Editar perfil (FR-049): nome, e-mail e peso corporal opcional. Mantém o que foi digitado se falhar.
import { useState } from 'react'
import { useAuth } from '../../app/AuthContext'
import { useDb } from '../../app/DbContext'
import { RuleError } from '../../core/errors'
import type { Profile } from '../../core/types'
import { NAME_MAX, updateProfile } from '../../data/repos/profile'
import { Button } from '../../ui/Button'
import { save } from '../../ui/save'
import { Sheet } from '../../ui/Sheet'
import { toast } from '../../ui/Toast'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const fmtKg = (n: number | null) => (n === null ? '' : String(n).replace('.', ','))

function parseKg(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n)) throw new RuleError('Informe um peso corporal válido.')
  return n
}

export function ProfileSheet({ profile, email, onClose }: { profile: Profile; email: string | null; onClose: () => void }) {
  const db = useDb()
  const auth = useAuth()
  const [name, setName] = useState(profile.name)
  const [mail, setMail] = useState(email ?? '')
  const [kg, setKg] = useState(fmtKg(profile.bodyWeightKg))
  const [busy, setBusy] = useState(false)

  async function submit() {
    const newMail = mail.trim()
    const mailChanged = !!newMail && newMail !== (email ?? '')
    if (mailChanged && !EMAIL.test(newMail)) return toast.show({ text: 'Confira o e-mail.' })
    setBusy(true)
    try {
      const saved = await save(() => updateProfile(db, { name, bodyWeightKg: parseKg(kg) }))
      if (!saved) return
      if (mailChanged) {
        try {
          await auth.changeEmail(newMail)
          toast.show({ text: `Enviamos um link para ${newMail}. O e-mail muda quando você confirmar.`, durationMs: 6000 })
        } catch {
          toast.show({ text: 'Não foi possível trocar o e-mail. Confira a internet e tente de novo.', kind: 'error' })
          return
        }
      }
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open title="Editar perfil" onClose={onClose}>
      <input className="f" aria-label="Nome" placeholder="Nome" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} />
      <input className="f" aria-label="E-mail" placeholder="E-mail" type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} />
      <input
        className="f"
        aria-label="Peso corporal em kg"
        placeholder="Peso corporal (kg), opcional"
        inputMode="decimal"
        value={kg}
        onChange={(e) => setKg(e.target.value)}
      />
      <Button disabled={busy} onClick={() => void submit()}>
        Salvar
      </Button>
    </Sheet>
  )
}
