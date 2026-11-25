// Nova senha (FR-001a): aberta pelo link do e-mail; depois de salvar, a pessoa já está dentro.
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Button } from '../../ui/Button'
import { toast } from '../../ui/Toast'
import { authMessage, isNetworkError, PASSWORD_MIN } from './authMessage'
import './entrada.css'

export function NovaSenhaPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [busy, setBusy] = useState(false)

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    if (p1.length < PASSWORD_MIN) return toast.show({ text: 'A senha precisa ter 8 caracteres ou mais' })
    if (p1 !== p2) return toast.show({ text: 'As senhas não são iguais' })
    setBusy(true)
    try {
      await auth.setNewPassword(p1)
      toast.show({ text: 'Senha alterada' })
      navigate('/', { replace: true })
    } catch (err) {
      toast.show({
        text: isNetworkError(err) ? 'Sem conexão. Tente novamente.' : authMessage(err),
        kind: 'error',
        action: { label: 'Tentar novamente', onClick: () => void salvar(e) },
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page onb">
      <div className="onb-top">
        <span className="lbl">Último passo</span>
        <h1>Crie uma nova senha</h1>
        <span className="mu">Mínimo de 8 caracteres.</span>
      </div>
      <form className="grow onb-form" onSubmit={salvar} noValidate>
        <input className="f" type="password" autoComplete="new-password" placeholder="Nova senha" aria-label="Nova senha" value={p1} onChange={(e) => setP1(e.target.value)} />
        <input className="f" type="password" autoComplete="new-password" placeholder="Confirme a senha" aria-label="Confirme a senha" value={p2} onChange={(e) => setP2(e.target.value)} />
        <Button type="submit" disabled={busy}>
          Salvar e entrar
        </Button>
      </form>
    </div>
  )
}
