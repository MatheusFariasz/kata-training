import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'

/** Folha simples para dar nome (ficha). Mantém o texto se a gravação falhar. */
export function NameSheet({
  title,
  value,
  max,
  onSave,
  onClose,
}: {
  title: string
  value: string
  max: number
  onSave: (name: string) => Promise<boolean>
  onClose: () => void
}) {
  const [name, setName] = useState(value)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.select(), [])
  return (
    <Sheet open title={title} onClose={onClose}>
      <input ref={input} className="f" aria-label={title} value={name} maxLength={max} onChange={(e) => setName(e.target.value)} autoFocus />
      <Button onClick={async () => (await onSave(name)) && onClose()}>Salvar</Button>
    </Sheet>
  )
}
