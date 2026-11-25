import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { listExercises } from '../../data/repos/fichaExercises'
import { activeFicha, createFicha } from '../../data/repos/fichas'
import { makeSession, USER_A } from '../../test/factories'
import { openTestDb, renderFichas, resetTestDb, seedFicha } from './testkit'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

describe('Adicionar exercício', () => {
  it('busca por trecho na biblioteca e adiciona no fim do treino', async () => {
    const { c } = await seedFicha(db)
    renderFichas(db, `/fichas/${c.id}`)
    await userEvent.click(await screen.findByRole('button', { name: '+ Adicionar exercício' }))
    const sheet = screen.getByRole('dialog', { name: 'Adicionar exercício' })
    const search = within(sheet).getByRole('textbox', { name: 'Buscar exercício' })
    await userEvent.type(search, 'sup')
    const options = within(sheet).getAllByRole('button')
    expect(options.length).toBeGreaterThan(0)
    for (const o of options) expect(o.textContent?.toLowerCase()).toContain('sup')
    await userEvent.type(search, 'ino reto')
    await userEvent.click(within(sheet).getByRole('button', { name: /^Supino reto\+?$/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('Adicionado à ficha')
    expect(await listExercises(db, c.id)).toEqual([expect.objectContaining({ exerciseRef: 'lib:supino-reto', sets: 3, repMin: 8, repMax: 12 })])
  })

  it('sem resultado oferece "Criar “texto”" e cria um exercício próprio', async () => {
    const { c } = await seedFicha(db)
    renderFichas(db, `/fichas/${c.id}`)
    await userEvent.click(await screen.findByRole('button', { name: '+ Adicionar exercício' }))
    const sheet = screen.getByRole('dialog', { name: 'Adicionar exercício' })
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Buscar exercício' }), 'Agachamento zercher xyz')
    await userEvent.click(within(sheet).getByRole('button', { name: /Criar “Agachamento zercher xyz”/ }))
    await waitFor(async () => expect(await listExercises(db, c.id)).toHaveLength(1))
    const [e] = await listExercises(db, c.id)
    expect(e.exerciseRef).toMatch(/^custom:/)
    expect(e.name).toBe('Agachamento zercher xyz')
    expect(await db.customExercises.count()).toBe(1)
  })
})

describe('Suas fichas', () => {
  const openSheet = async () => {
    await userEvent.click(await screen.findByRole('button', { name: /Em uso/ }))
    return screen.getByRole('dialog', { name: 'Suas fichas' })
  }

  it('renomeia a ficha em uso', async () => {
    const { ficha } = await seedFicha(db)
    renderFichas(db)
    const sheet = await openSheet()
    await userEvent.click(within(sheet).getByRole('button', { name: /Hipertrofia.*toque para renomear/ }))
    const name = screen.getByRole('textbox', { name: 'Nome da ficha' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Força 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => expect((await db.fichas.get(ficha.id))?.name).toBe('Força 2026'))
  })

  it('ativa uma guardada', async () => {
    const antiga = await createFicha(db, USER_A, 'Antiga')
    await seedFicha(db)
    renderFichas(db)
    const sheet = await openSheet()
    await userEvent.click(within(sheet).getByRole('button', { name: /Antiga.*toque para usar/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('Ficha “Antiga” ativa')
    expect((await activeFicha(db))?.id).toBe(antiga.id)
  })

  it('"Copiar a atual" cria a cópia em uso e pede o nome', async () => {
    await seedFicha(db)
    renderFichas(db)
    const sheet = await openSheet()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Copiar a atual' }))
    expect(await screen.findByRole('textbox', { name: 'Nome da nova ficha' })).toHaveValue('Hipertrofia 2')
    expect((await activeFicha(db))?.name).toBe('Hipertrofia 2')
  })

  it('"Nova" cria uma ficha vazia em uso', async () => {
    await seedFicha(db)
    renderFichas(db)
    const sheet = await openSheet()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Nova' }))
    expect(await screen.findByRole('textbox', { name: 'Nome da nova ficha' })).toHaveValue('Nova ficha')
  })

  it('com treino em andamento pede para terminar antes', async () => {
    const antiga = await createFicha(db, USER_A, 'Antiga')
    const { ficha } = await seedFicha(db)
    await saveRow(db, 'sessions', makeSession({ status: 'in_progress', finishedAt: null }))
    renderFichas(db)
    const sheet = await openSheet()
    await userEvent.click(within(sheet).getByRole('button', { name: /Antiga/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('Finalize o treino atual antes de trocar de ficha.')
    expect((await activeFicha(db))?.id).toBe(ficha.id)
    expect((await db.fichas.get(antiga.id))?.isActive).toBe(false)
  })
})
