import { describe, expect, it } from 'vitest'
import { makeProfile } from '../test/factories'
import type { Profile } from './types'
import { groupOf, isOn, soundPrefsOf } from './sound'

/** Linha gravada antes da Feature 2: sem os campos novos. */
const legacy = (sound: boolean): Profile => {
  const { soundSet, soundRest, soundRecord, volume, textSize, ...rest } = makeProfile({ sound })
  void [soundSet, soundRest, soundRecord, volume, textSize]
  return rest as Profile
}

describe('grupos de som (FR-007)', () => {
  it('cada som pertence a um grupo', () => {
    expect([groupOf('set'), groupOf('warm')]).toEqual(['set', 'set'])
    expect(groupOf('rest')).toBe('rest')
    expect([groupOf('pr'), groupOf('rare'), groupOf('done')]).toEqual(['record', 'record', 'record'])
  })

  it('toca só com o grupo ligado e volume acima de zero', () => {
    const p = { set: false, rest: true, record: true, volume: 50 }
    expect(isOn('set', p)).toBe(false)
    expect(isOn('rest', p)).toBe(true)
    expect(isOn('rest', { ...p, volume: 0 })).toBe(false)
  })
})

describe('perfil de antes desta versão (FR-013)', () => {
  it('sons ligados viram os três grupos ligados em 100%', () => {
    expect(soundPrefsOf(legacy(true))).toEqual({ set: true, rest: true, record: true, volume: 100 })
  })
  it('sons desligados viram os três desligados', () => {
    expect(soundPrefsOf(legacy(false))).toEqual({ set: false, rest: false, record: false, volume: 100 })
  })
  it('os campos novos valem mais que o antigo', () => {
    expect(soundPrefsOf(makeProfile({ sound: true, soundSet: false, volume: 30 }))).toEqual({ set: false, rest: true, record: true, volume: 30 })
  })
})
