import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KataDb } from '../../data/db'
import { createFicha } from '../../data/repos/fichas'
import { listTreinos } from '../../data/repos/treinos'
import { USER_A } from '../../test/factories'
import { failNextPut, openTestDb, renderFichas, resetTestDb, seedFicha } from './testkit'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

describe('detalhe do treino', () => {
  it('mostra selo, nome, ficha e os exercícios com séries × faixa', async () => {
    const { a } = await seedFicha(db)
    renderFichas(db, `/fichas/${a.id}`)
    expect(await screen.findByRole('heading', { name: 'Peito e tríceps' })).toBeInTheDocument()
    expect(screen.getByText('Treino A · Hipertrofia')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Supino reto/ })).toHaveTextContent('3 × 8–12')
  })

  it('estado vazio "Nenhum exercício ainda."', async () => {
    const { c } = await seedFicha(db)
    renderFichas(db, `/fichas/${c.id}`)
    expect(await screen.findByText('Nenhum exercício ainda.')).toBeInTheDocument()
  })

  it('lápis edita nome e cor', async () => {
    const { a } = await seedFicha(db)
    renderFichas(db, `/fichas/${a.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Editar nome e cor' }))
    const sheet = screen.getByRole('dialog', { name: 'Treino A' })
    const name = within(sheet).getByRole('textbox', { name: 'Nome do treino' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Peito')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ameixa' }))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('heading', { name: 'Peito' })).toBeInTheDocument()
    expect(await db.treinos.get(a.id)).toMatchObject({ name: 'Peito', color: 'ameixa' })
  })

  it('lixeira pede confirmação, avisa do histórico e reposiciona as letras', async () => {
    const { b, c } = await seedFicha(db)
    const router = renderFichas(db, `/fichas/${b.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir treino B' }))
    const sheet = screen.getByRole('dialog', { name: 'Excluir treino B?' })
    expect(sheet).toHaveTextContent('3 exercícios saem desta ficha. O histórico continua salvo.')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Excluir treino B' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/fichas'))
    expect((await db.treinos.get(c.id))?.position).toBe(1)
  })

  it('não deixa excluir o último treino da ficha', async () => {
    const f = await createFicha(db, USER_A, 'Só um')
    const [only] = await listTreinos(db, f.id)
    renderFichas(db, `/fichas/${only.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir treino A' }))
    expect(await screen.findByRole('status')).toHaveTextContent('A ficha precisa de ao menos um treino.')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('editar exercício', () => {
  it('séries, faixa e passo, com a regra explicada', async () => {
    const { a, supino } = await seedFicha(db)
    renderFichas(db, `/fichas/${a.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /Supino reto/ }))
    const sheet = screen.getByRole('dialog', { name: 'Editar exercício' })
    await userEvent.click(within(sheet).getByRole('button', { name: 'Mais séries' }))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Menos repetições no máximo' }))
    await userEvent.click(within(sheet).getByRole('button', { name: '+5 kg' }))
    expect(within(sheet).getByText(/^Faça 4 séries/)).toHaveTextContent(
      'Faça 4 séries de 8 a 11 reps. Chegou em 11? Na próxima vez a carga sobe 5 kg e você volta para 8.',
    )
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await db.fichaExercises.get(supino.id)).toMatchObject({ sets: 4, repMin: 8, repMax: 11, loadStep: 5 })
  })

  it('"Remover da ficha" é vermelho e pede um segundo toque', async () => {
    const { a, supino } = await seedFicha(db)
    renderFichas(db, `/fichas/${a.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /Supino reto/ }))
    const remove = screen.getByRole('button', { name: 'Remover da ficha' })
    expect(remove).toHaveClass('danger')
    await userEvent.click(remove)
    expect((await db.fichaExercises.get(supino.id))?.deletedAt).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Toque de novo para remover' }))
    await waitFor(async () => expect((await db.fichaExercises.get(supino.id))?.deletedAt).not.toBeNull())
    await waitFor(() => expect(screen.queryByRole('button', { name: /Supino reto/ })).toBeNull())
  })

  it('falha ao salvar mantém o que foi ajustado e tenta de novo', async () => {
    const { a, supino } = await seedFicha(db)
    renderFichas(db, `/fichas/${a.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /Supino reto/ }))
    const sheet = screen.getByRole('dialog', { name: 'Editar exercício' })
    await userEvent.click(within(sheet).getByRole('button', { name: 'Mais séries' }))
    failNextPut(db, 'fichaExercises')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Salvar' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível salvar.')
    expect(within(screen.getByRole('dialog')).getByLabelText('Séries: 4')).toBeInTheDocument()
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(async () => expect((await db.fichaExercises.get(supino.id))?.sets).toBe(4))
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    const { a } = await seedFicha(db)
    const get = vi.spyOn(db.treinos, 'get').mockRejectedValue(new Error('banco travado'))
    renderFichas(db, `/fichas/${a.id}`)
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    get.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'Peito e tríceps' })).toBeInTheDocument()
  })
})
