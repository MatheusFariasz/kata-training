import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { makeProfile } from '../../test/factories'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { Coach } from './Coach'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

function Screen({ onDone }: { onDone?: () => void }) {
  return (
    <DbContext.Provider value={db}>
      <button data-tip="add">+ Adicionar exercício</button>
      <button data-tip="editar">Lápis</button>
      <Coach screen="fdet" onDone={onDone} />
    </DbContext.Provider>
  )
}

describe('dicas', () => {
  it('na primeira visita mostra os passos com "Próxima" e "Entendi" e marca a tela como vista', async () => {
    await saveRow(db, 'profiles', makeProfile({ tipsSeen: [] }))
    const onDone = vi.fn()
    render(<Screen onDone={onDone} />)
    const tip = await screen.findByRole('dialog', { name: 'Dica' })
    expect(tip).toHaveTextContent('Comece adicionando os exercícios deste treino.')
    expect(tip).toHaveTextContent('1 de 2')
    await userEvent.click(within(tip).getByRole('button', { name: 'Próxima' }))
    const tip2 = screen.getByRole('dialog', { name: 'Dica' })
    expect(tip2).toHaveTextContent('O lápis muda o nome e a cor do treino. A lixeira exclui.')
    expect(within(tip2).queryByRole('button', { name: 'Pular' })).toBeNull()
    await userEvent.click(within(tip2).getByRole('button', { name: 'Entendi' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onDone).toHaveBeenCalled()
    await waitFor(async () => expect((await db.profiles.get(makeProfile().id))?.tipsSeen).toEqual(['fdet']))
  })

  it('"Pular" encerra e também marca como vista', async () => {
    await saveRow(db, 'profiles', makeProfile({ tipsSeen: [] }))
    render(<Screen />)
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Dica' })).getByRole('button', { name: 'Pular' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(async () => expect((await db.profiles.get(makeProfile().id))?.tipsSeen).toEqual(['fdet']))
  })

  it('tela já vista não mostra de novo', async () => {
    await saveRow(db, 'profiles', makeProfile({ tipsSeen: ['fdet'] }))
    render(<Screen />)
    await new Promise((r) => setTimeout(r, 400))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('sem o perfil no aparelho (ainda não chegou da nuvem), não mostra', async () => {
    render(<Screen />)
    await new Promise((r) => setTimeout(r, 400))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
