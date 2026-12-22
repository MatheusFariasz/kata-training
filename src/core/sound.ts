// Grupos de som (Feature 2, FR-007 e FR-013). Regra pura: quem toca é src/ui/sound.ts.
import type { Profile } from './types'

export type SoundKind = 'set' | 'warm' | 'rest' | 'pr' | 'rare' | 'done'
export type SoundGroup = 'set' | 'rest' | 'record'

export interface SoundPrefs {
  set: boolean
  rest: boolean
  record: boolean
  /** 0 a 100, de 10 em 10. */
  volume: number
}

export const VOLUME_STEP = 10
export const DEFAULT_SOUND: SoundPrefs = { set: true, rest: true, record: true, volume: 100 }

const GROUP: Record<SoundKind, SoundGroup> = { set: 'set', warm: 'set', rest: 'rest', pr: 'record', rare: 'record', done: 'record' }
export const groupOf = (kind: SoundKind): SoundGroup => GROUP[kind]

export const isOn = (kind: SoundKind, p: SoundPrefs): boolean => p.volume > 0 && p[groupOf(kind)]

type SoundFields = Pick<Profile, 'sound'> & Partial<Pick<Profile, 'soundSet' | 'soundRest' | 'soundRecord' | 'volume'>>

/** Uma linha guardada no aparelho antes da Feature 2 não tem os campos novos: vale o ajuste único antigo. */
export const soundPrefsOf = (p: SoundFields): SoundPrefs => ({
  set: p.soundSet ?? p.sound,
  rest: p.soundRest ?? p.sound,
  record: p.soundRecord ?? p.sound,
  volume: p.volume ?? DEFAULT_SOUND.volume,
})
