import { useEffect, useRef, useState, type ButtonHTMLAttributes, type PointerEvent } from 'react'

type Variant = 'primary' | 'ghost' | 'danger' | 'ok'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  /** Pede um segundo toque: o primeiro mostra este texto e só o segundo, em até 3 s, executa. */
  confirmLabel?: string
}

const CONFIRM_MS = 3000

/** Botão com profundidade: afunda ao apertar e volta com mola. */
export function Button({ variant = 'primary', confirmLabel, className, onClick, onPointerDown, children, ...rest }: ButtonProps) {
  const [down, setDown] = useState(false)
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!down) return
    const up = () => setDown(false)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [down])

  const cls = ['btn', variant !== 'primary' && variant, down && 'down', armed && 'armed', className].filter(Boolean).join(' ')

  return (
    <button
      type="button"
      {...rest}
      className={cls}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        setDown(true)
        onPointerDown?.(e)
      }}
      onClick={(e) => {
        if (confirmLabel && !armed) {
          setArmed(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setArmed(false), CONFIRM_MS)
          return
        }
        clearTimeout(timer.current)
        setArmed(false)
        onClick?.(e)
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}
