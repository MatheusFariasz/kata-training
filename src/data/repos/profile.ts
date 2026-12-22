// Perfil (data-model.md › profiles.name, profiles.body_weight_kg, profiles.rest_s, profiles.rest_warm_s,
// profiles.vibration, profiles.sound, profiles.quotes, profiles.theme, profiles.tips_seen, profiles.today_pick).
// O perfil nasce na nuvem junto com a conta; aqui só se edita o que já chegou.
import { RuleError } from '../../core/errors'
import { soundPrefsOf } from '../../core/sound'
import { TEXT_SIZES, THEMES, type Profile } from '../../core/types'
import type { KataDb, Local } from '../db'
import { saveRow } from './base'

export const NAME_MAX = 60
export const REST_MIN = 15
export const REST_MAX = 600
export const REST_WARM_MAX = 300

export async function getProfile(db: KataDb): Promise<Local<Profile> | undefined> {
  const p = await db.profiles.get(db.userId)
  return p && !p.deletedAt ? p : undefined
}

export type ProfilePatch = Partial<Pick<Profile, 'name' | 'bodyWeightKg' | 'restS' | 'restWarmS' | 'vibration' | 'soundSet' | 'soundRest' | 'soundRecord' | 'volume' | 'textSize' | 'quotes' | 'theme' | 'tipsSeen' | 'todayPick'>>

function check(p: ProfilePatch): ProfilePatch {
  const out = { ...p }
  if (out.name !== undefined) {
    const n = out.name.replace(/\s+/g, ' ').trim()
    if (!n || n.length > NAME_MAX) throw new RuleError(`O nome precisa ter de 1 a ${NAME_MAX} caracteres.`)
    out.name = n
  }
  if (out.bodyWeightKg !== undefined && out.bodyWeightKg !== null && !(out.bodyWeightKg > 0 && out.bodyWeightKg < 400))
    throw new RuleError('Informe um peso corporal válido.')
  if (out.restS !== undefined && !(out.restS >= REST_MIN && out.restS <= REST_MAX)) throw new RuleError('Descanso entre 0:15 e 10:00.')
  if (out.restWarmS !== undefined && !(out.restWarmS >= 0 && out.restWarmS <= REST_WARM_MAX)) throw new RuleError('Descanso do aquecimento até 5:00.')
  if (out.theme !== undefined && !THEMES.includes(out.theme)) throw new RuleError('Tema inválido.')
  if (out.volume !== undefined && !(out.volume >= 0 && out.volume <= 100 && out.volume % 10 === 0)) throw new RuleError('Volume de 0 a 100%.')
  if (out.textSize !== undefined && !TEXT_SIZES.includes(out.textSize)) throw new RuleError('Tamanho de texto inválido.')
  return out
}

const SOUND_KEYS = ['soundSet', 'soundRest', 'soundRecord', 'volume'] as const

/** Mudou um som: completa a linha antiga e mantém `sound` para quem ainda usa a versão anterior. */
function withSound(p: Local<Profile>, patch: ProfilePatch): Partial<Profile> {
  if (!SOUND_KEYS.some((k) => patch[k] !== undefined)) return patch
  const s = soundPrefsOf(p)
  const next = { soundSet: s.set, soundRest: s.rest, soundRecord: s.record, volume: s.volume, ...patch }
  return { ...next, sound: next.soundSet || next.soundRest || next.soundRecord }
}

/** Edita o perfil. Sem perfil no aparelho (ainda não chegou da nuvem), avisa para tentar de novo. */
export async function updateProfile(db: KataDb, patch: ProfilePatch): Promise<Profile> {
  const clean = check(patch)
  return db.transaction('rw', db.profiles, db.outbox, async () => {
    const p = await getProfile(db)
    if (!p) throw new Error('Perfil ainda não chegou da nuvem')
    const next = { ...p, ...withSound(p, clean) }
    await saveRow(db, 'profiles', next)
    return next
  })
}

/** Marca as dicas de uma tela como vistas (uma vez por tela, FR-004). */
export async function markTipsSeen(db: KataDb, key: string): Promise<void> {
  const p = await getProfile(db)
  if (!p || p.tipsSeen.includes(key)) return
  await updateProfile(db, { tipsSeen: [...p.tipsSeen, key] })
}

/** "Rever as dicas do app": cada tela volta a mostrar as dicas uma vez. */
export async function resetTips(db: KataDb): Promise<void> {
  await updateProfile(db, { tipsSeen: [] })
}
