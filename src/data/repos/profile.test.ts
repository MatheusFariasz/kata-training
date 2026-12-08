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

  it('rever as dicas limpa as telas vistas', async () => {
    await saveRow(db, 'profiles', makeProfile())
    await markTipsSeen(db, 'home')
    await markTipsSeen(db, 'me')
    expect((await getProfile(db))?.tipsSeen).toEqual(['home', 'me'])
    await resetTips(db)
    expect((await getProfile(db))?.tipsSeen).toEqual([])
  })
})
