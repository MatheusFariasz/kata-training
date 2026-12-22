// Sons (Feature 2, US3): volume, três grupos e "Testar som".
import { platform } from '../../app/installState'
import { VOLUME_STEP, type SoundGroup, type SoundPrefs } from '../../core/sound'
import type { ProfilePatch } from '../../data/repos/profile'
import { Button } from '../../ui/Button'
import { Stepper, Toggle } from '../../ui/Setting'
import { Sheet } from '../../ui/Sheet'
import { testSound } from '../../ui/sound'

const GROUPS: { id: SoundGroup; field: 'soundSet' | 'soundRest' | 'soundRecord'; label: string; sub: string }[] = [
  { id: 'set', field: 'soundSet', label: 'Ao registrar série', sub: 'Madeira, também no aquecimento' },
  { id: 'rest', field: 'soundRest', label: 'Fim do descanso', sub: 'Sino' },
  { id: 'record', field: 'soundRecord', label: 'Recordes e conclusão', sub: 'Taiko, koto e sino' },
]

/** O que aparece na linha "Sons" de Pessoal. */
export function soundSummary(p: SoundPrefs): string {
  const on = GROUPS.filter((g) => p[g.id]).length
  if (!on || !p.volume) return 'desligados'
  return on === GROUPS.length ? `${p.volume}%` : `${on} de ${GROUPS.length} · ${p.volume}%`
}

export function SoundSheet({ prefs, onChange, onClose }: { prefs: SoundPrefs; onChange: (p: ProfilePatch) => void; onClose: () => void }) {
  return (
    <Sheet open title="Sons" onClose={onClose}>
      <div>
        <Stepper label="Volume" value={prefs.volume} min={0} max={100} step={VOLUME_STEP} format={(v) => `${v}%`} onChange={(volume) => onChange({ volume })} />
        {GROUPS.map((g) => (
          <div key={g.id} className="sndg">
            <Toggle label={g.label} sub={g.sub} on={prefs[g.id]} onChange={(on) => onChange({ [g.field]: on })} />
            <button type="button" className="link" aria-label={`Testar som: ${g.label}`} onClick={() => testSound(g.id, prefs.volume)}>
              Testar som
            </button>
          </div>
        ))}
      </div>
      {prefs.volume === 0 && <p className="warnbox">O volume está em zero: nenhum som toca.</p>}
      {platform().startsWith('ios') && (
        <p className="mu small">Não ouviu? A chave de silencioso na lateral do iPhone cala os sons do Kata. Eles não param a sua música.</p>
      )}
      <Button variant="ghost" onClick={onClose}>
        Fechar
      </Button>
    </Sheet>
  )
}
