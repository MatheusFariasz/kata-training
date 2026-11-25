// Entrada (US5, FR-001, FR-001a): criar conta (Google ou e-mail), entrar, "Esqueci a senha".
// Criar conta e entrar precisam de internet; sem rede, a tela avisa e oferece tentar de novo.
import { useState, type FormEvent } from 'react'
import { useAuth } from '../../app/AuthContext'
import { Button } from '../../ui/Button'
import { Logo } from '../../ui/Logo'
import { toast } from '../../ui/Toast'
import { authMessage, isNetworkError, PASSWORD_MIN, validEmail } from './authMessage'
import './entrada.css'

type Mode = 'criar' | 'entrar' | 'esqueci' | 'enviado' | 'confirme' | 'offline'

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4z" fill="#4285F4" />
    <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" />
    <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#FBBC05" />
    <path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.8 9.4 6 12 6z" fill="#EA4335" />
  </svg>
)

export function ContaPage() {
  const auth = useAuth()
  const [mode, setMode] = useState<Mode>(() => (navigator.onLine ? 'criar' : 'offline'))
  const [back, setBack] = useState<Mode>('criar')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<void>) => {
    if (!navigator.onLine) {
      setBack(mode)
      setMode('offline')
      return
    }
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      if (isNetworkError(e)) {
        setBack(mode)
        setMode('offline')
      } else toast.show({ text: authMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  const google = () => void run(() => auth.signInWithGoogle())

  const criar = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !validEmail(email)) return toast.show({ text: 'Preencha nome e um e-mail válido' })
    if (password.length < PASSWORD_MIN) return toast.show({ text: 'A senha precisa ter 8 caracteres ou mais' })
    void run(async () => {
      const r = await auth.signUp(name.trim(), email.trim(), password)
      if (r === 'confirm-email') setMode('confirme')
    })
  }

  const entrar = (e: FormEvent) => {
    e.preventDefault()
    if (!validEmail(email) || !password) return toast.show({ text: 'Preencha o e-mail e a senha' })
    void run(() => auth.signIn(email.trim(), password))
  }

  const enviar = (e?: FormEvent) => {
    e?.preventDefault()
    if (!validEmail(email)) return toast.show({ text: 'Informe um e-mail válido' })
    void run(async () => {
      await auth.forgotPassword(email.trim())
      setMode('enviado')
    })
  }

  if (mode === 'offline')
    return (
      <div className="page onb">
        <div className="onb-hero">
          <Logo />
          <h1>Sem conexão</h1>
          <span className="mu">É necessário estar conectado à internet para criar a conta ou entrar. Depois disso, o Kata funciona sem conexão.</span>
        </div>
        <div className="grow onb-mid">
          <Button onClick={() => navigator.onLine ? setMode(back === 'offline' ? 'criar' : back) : toast.show({ text: 'Ainda sem conexão.' })}>
            Tentar novamente
          </Button>
        </div>
      </div>
    )

  if (mode === 'confirme')
    return (
      <div className="page onb">
        <div className="onb-top">
          <span className="lbl">Quase lá</span>
          <h1>Confirme seu e-mail</h1>
          <span className="mu">
            Enviamos um link para <b className="fg">{email}</b>. Abra-o no celular para ativar a conta.
          </span>
        </div>
        <div className="grow onb-mid">
          <button type="button" className="link" onClick={() => setMode('entrar')}>
            Já confirmei: entrar
          </button>
        </div>
      </div>
    )

  if (mode === 'esqueci' || mode === 'enviado')
    return (
      <div className="page onb">
        {mode === 'esqueci' ? (
          <>
            <div className="row">
              <button type="button" className="back" aria-label="Voltar" onClick={() => setMode('entrar')}>
                ‹
              </button>
              <h1>Esqueci a senha</h1>
            </div>
            <span className="mu">Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.</span>
            <form className="grow onb-form" onSubmit={enviar} noValidate>
              <input className="f" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Button type="submit" disabled={busy}>
                Enviar link
              </Button>
            </form>
          </>
        ) : (
          <>
            <div className="onb-top">
              <span className="lbl">E-mail enviado</span>
              <h1>Confira seu e-mail</h1>
              <span className="mu">
                Enviamos um link para <b className="fg">{email}</b>. Abra-o no celular para criar uma nova senha. Caso não encontre, verifique a caixa de spam.
              </span>
            </div>
            <div className="grow onb-form">
              <Button variant="ghost" disabled={busy} onClick={() => enviar()}>
                Reenviar o link
              </Button>
              <button type="button" className="link center" onClick={() => setMode('entrar')}>
                Voltar para entrar
              </button>
            </div>
          </>
        )}
      </div>
    )

  if (mode === 'entrar')
    return (
      <div className="page onb">
        <div className="row">
          <button type="button" className="back" aria-label="Voltar" onClick={() => setMode('criar')}>
            ‹
          </button>
          <h1>Entrar</h1>
        </div>
        <form className="grow onb-form mid" onSubmit={entrar} noValidate>
          <button type="button" className="alt" onClick={google}>
            <GoogleIcon />
            Continuar com Google
          </button>
          <div className="or">ou com e-mail</div>
          <input className="f" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="f" type="password" autoComplete="current-password" placeholder="Senha" aria-label="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" disabled={busy}>
            Entrar
          </Button>
          <button type="button" className="link center" onClick={() => setMode('esqueci')}>
            Esqueci a senha
          </button>
        </form>
      </div>
    )

  return (
    <div className="page onb">
      <div className="onb-hero">
        <Logo />
        <h1>Crie sua conta</h1>
        <span className="mu">Seus treinos salvos em qualquer celular.</span>
      </div>
      <form className="grow onb-form mid" onSubmit={criar} noValidate>
        <button type="button" className="alt" onClick={google}>
          <GoogleIcon />
          Continuar com Google
        </button>
        <div className="or">ou com e-mail</div>
        <input className="f" autoComplete="name" placeholder="Seu nome" aria-label="Seu nome" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="f" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input
          className="f"
          type="password"
          autoComplete="new-password"
          placeholder="Senha (mínimo 8 caracteres)"
          aria-label="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" disabled={busy}>
          Criar conta
        </Button>
      </form>
      <div className="onb-foot">
        <span className="mu">
          Já tem conta?{' '}
          <button type="button" className="link" onClick={() => setMode('entrar')}>
            Entrar
          </button>
        </span>
      </div>
    </div>
  )
}
