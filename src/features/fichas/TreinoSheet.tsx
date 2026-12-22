import { useEffect, useRef, useState } from 'react'
import { TREINO_COLORS, type TreinoColor } from '../../core/types'
import { TREINO_NAME_MAX } from '../../data/repos/treinos'
import { Button } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'
import { TREINO_COLOR_LABEL, treinoColorVar } from '../../ui/theme'
import type { CSSProperties } from 'react'

/** Nome e cor do treino. A letra é automática, pela ordem na ficha. */
export function TreinoSheet({
  letter,
  isNew,
  name: initialName,
  color: initialColor,
  onSave,
  onClose,
}: {
  letter: string
  isNew: boolean
  name: string
  color: TreinoColor
  onSave: (v: { name: string; color: TreinoColor }) => Promise<boolean>
  onClose: () => void
}) {
  const [name, setName] = useState(initialName)
  const [color, setColor] = useState(initialColor)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (isNew) input.current?.select()
  }, [isNew])

  return (
    <Sheet open title={`${isNew ? 'Novo treino' : 'Treino'} ${letter}`} onClose={onClose}>
      <input
        ref={input}
        className="f"
        aria-label="Nome do treino"
        placeholder="Ex.: Peito e tríceps"
        value={name}
        maxLength={TREINO_NAME_MAX}
        autoFocus={isNew}
        onChange={(e) => setName(e.target.value)}
      />
      <span className="lbl">Cor da tag</span>
      <div className="swatch">
        {TREINO_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={TREINO_COLOR_LABEL[c]}
            aria-pressed={c === color}
            style={{ '--tc': treinoColorVar(c) } as CSSProperties}
            onClick={() => setColor(c)}
          />
        ))}
      </div>
      <p className="mu" style={{ fontSize: 'calc(12px * var(--ts))' }}>
        A letra {letter} vem da ordem na ficha e aparece no calendário e na semana junto com a cor.
      </p>
      <Button onClick={async () => (await onSave({ name, color })) && onClose()}>Salvar</Button>
    </Sheet>
  )
}
