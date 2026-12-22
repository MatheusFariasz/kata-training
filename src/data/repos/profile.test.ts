import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RuleError } from '../../core/errors'
import { makeProfile, USER_A } from '../../test/factories'
import { closeAccountDb, openAccountDb, type KataDb } from '../db'
import { saveRow } from './base'
import { getProfile, markTipsSeen, resetTips, updateProfile } from './profile'

let db: KataDb
beforeEach(async () => {
  db = await openAccountDb(USER_A)
})
afterEach(async () => {
  closeAccountDb()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('perfil', () => {
  it('sem perfil no aparelho, editar falha (ainda não chegou da nuvem)', async () => {
    await expect(updateProfile(db, { restS: 120 })).rejects.toThrow()
  })

  it('edita e coloca na fila de envio', async () => {
    await saveRow(db, 'profiles', makeProfile())
    await db.outbox.clear()
    await updateProfile(db, { name: '  Ana   Paula ', restS: 120, bodyWeightKg: 72.5, theme: 'dark' })
    expect(await getProfile(db)).toMatchObject({ name: 'Ana Paula', restS: 120, bodyWeightKg: 72.5, theme: 'dark' })
    expect(await db.outbox.count()).toBe(1)
  })

  it('limites: descanso 0:15 a 10:00, aquecimento 0:00 a 5:00, nome de 1 a 60', async () => {
    await saveRow(db, 'profiles', makeProfile())
    for (const p of [{ restS: 0 }, { restS: 615 }, { restWarmS: -15 }, { restWarmS: 315 }, { name: ' ' }, { bodyWeightKg: 0 }])
      await expect(updateProfile(db, p)).rejects.toBeInstanceOf(RuleError)
    await updateProfile(db, { restS: 15, restWarmS: 0, bodyWeightKg: null })
    await updateProfile(db, { restS: 600, restWarmS: 300 })
    expect(await getProfile(db)).toMatchObject({ restS: 600, restWarmS: 300, bodyWeightKg: null })
  })

  it('sons: grupos, volume de 10 em 10 e o campo antigo acompanhando (FR-008, FR-013)', async () => {
    await saveRow(db, 'profiles', makeProfile())
    await updateProfile(db, { soundSet: false, volume: 40 })
    expect(await getProfile(db)).toMatchObject({ soundSet: false, soundRest: true, volume: 40, sound: true })
    await updateProfile(db, { soundRest: false, soundRecord: false })
    expect(await getProfile(db)).toMatchObject({ sound: false })
    for (const volume of [-10, 110, 45]) await expect(updateProfile(db, { volume })).rejects.toBeInstanceOf(RuleError)
  })

  it('linha antiga com sons desligados: ligar um grupo não liga os outros', async () => {
    const p = makeProfile({ sound: false }) as unknown as Record<string, unknown>
    for (const k of ['soundSet', 'soundRest', 'soundRecord', 'volume']) delete p[k]
    await saveRow(db, 'profiles', p as never)
    await updateProfile(db, { soundRest: true })
    expect(await getProfile(db)).toMatchObject({ soundSet: false, soundRest: true, soundRecord: false, volume: 100, sound: true })
  })

  it('tamanho do texto só aceita os três valores (FR-018)', async () => {
    await saveRow(db, 'profiles', makeProfile())
    await updateProfile(db, { textSize: 'xl' })
    expect((await getProfile(db))?.textSize).toBe('xl')
    await expect(updateProfile(db, { textSize: 'gigante' as never })).rejects.toBeInstanceOf(RuleError)
  })

  it('rever as dicas limpa as telas vistas', async () => {
    await saveRow(db, 'profiles', makeProfile())
    await markTipsSeen(db, 'home')
    await markTipsSeen(db, 'me')
    expect((await getProfile(db))?.tipsSeen).toEqual(['home', 'me'])
    await resetTips(db)
    expect((await getProfile(db))?.tipsSeen).toEqual([])
  })
})
