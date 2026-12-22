import { useEffect } from 'react'
import { create } from 'zustand'
import { say } from './announce'

export interface ToastData {
  text: string
  action?: { label: string; onClick: () => void }
  /** Some depois deste tempo; sem valor, fica até ser fechado ou trocado. */
  durationMs?: number
  /** pr: recorde programado (vermelho); rare: recorde surpresa (dourado). */
  kind?: 'info' | 'error' | 'pr' | 'rare'
}

interface ToastState {
  current: (ToastData & { id: number }) | null
}

const useToast = create<ToastState>(() => ({ current: null }))
let seq = 0

export const toast = {
  show(data: ToastData) {
    useToast.setState({ current: { durationMs: data.action || data.kind === 'error' ? undefined : 2500, ...data, id: ++seq } })
  },
  clear() {
    useToast.setState({ current: null })
  },
}

/** Padrão de erro ao gravar (FR-056): não some sozinho e oferece tentar de novo. */
export function showSaveError(retry: () => void) {
  toast.show({ text: 'Não foi possível salvar.', kind: 'error', action: { label: 'Tentar novamente', onClick: retry } })
}

export function ToastHost() {
  const t = useToast((s) => s.current)

  useEffect(() => {
    if (!t?.durationMs) return
    const id = t.id
    const timer = setTimeout(() => {
      if (useToast.getState().current?.id === id) toast.clear()
    }, t.durationMs)
    return () => clearTimeout(timer)
  }, [t])

  // Erro usa role=alert, que já é lido; o resto passa pela região única, que existe desde o começo.
  useEffect(() => {
    if (t && t.kind !== 'error') say(t.action ? `${t.text}. ${t.action.label} disponível.` : t.text)
  }, [t])

  if (!t) return null
  const err = t.kind === 'error'
  return (
    <div className={`toast${err ? ' err' : t.kind === 'pr' ? ' pr' : t.kind === 'rare' ? ' rare' : ''}`} role={err ? 'alert' : 'status'} aria-live={err ? 'assertive' : 'off'}>
      <span>{t.text}</span>
      {t.action && (
        <button
          type="button"
          onClick={() => {
            const a = t.action!
            toast.clear()
            a.onClick()
          }}
        >
          {t.action.label}
        </button>
      )}
    </div>
  )
}
