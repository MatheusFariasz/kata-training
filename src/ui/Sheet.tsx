import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { LiveRegion } from './announce'

export interface SheetProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

// O Safari não põe o foco no botão tocado, então guardamos o último toque.
let lastTapped: HTMLElement | null = null
if (typeof document !== 'undefined')
  document.addEventListener('click', (e) => (lastTapped = (e.target as Element | null)?.closest?.<HTMLElement>('button, a') ?? null), true)

const openers = new WeakMap<Element, HTMLElement | null>()

/** Quem abriu a folha. Aberta a partir de outra folha, vale quem abriu a primeira. */
function currentOpener(): HTMLElement | null {
  const active = document.activeElement as HTMLElement | null
  const from = active && active !== document.body ? active : lastTapped
  const parent = from?.closest('.sheet')
  return parent ? (openers.get(parent) ?? null) : from
}

function giveBack(opener: HTMLElement | null) {
  if (opener?.isConnected) return opener.focus({ preventScroll: true })
  const title = document.querySelector<HTMLElement>('main h1, main h2')
  title?.setAttribute('tabindex', '-1')
  title?.focus({ preventScroll: true })
}

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]'

/** Folha que sobe de baixo. Fecha tocando no fundo ou com Esc. */
export function Sheet(props: SheetProps) {
  return props.open ? <OpenSheet {...props} /> : null
}

function OpenSheet({ title, onClose, children }: SheetProps) {
  const titleId = useId()
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  // No primeiro render, antes de um campo com autoFocus levar o foco.
  const opener = useRef<HTMLElement | null | undefined>(undefined)
  if (opener.current === undefined) opener.current = currentOpener()

  useLayoutEffect(() => {
    const el = box.current!
    openers.set(el, opener.current ?? null)
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true })
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const to = opener.current ?? null
      // Depois do commit: só então se sabe se quem abriu ainda existe e se outra folha já pegou o foco.
      queueMicrotask(() => {
        const active = document.activeElement
        if (!active || active === document.body) giveBack(to)
      })
    }
  }, [])

  const trap = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const items = [...box.current!.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (!items.length) return e.preventDefault()
    const [first, last] = [items[0], items[items.length - 1]]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === box.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="shade" data-testid="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={trap}>
        <h3 id={titleId}>{title}</h3>
        {children}
        <LiveRegion sheet />
      </div>
    </div>
  )
}
