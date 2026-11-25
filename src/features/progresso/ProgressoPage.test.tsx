import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DbContext } from '../../app/DbContext'
import type { KataDb } from '../../data/db'
import { saveRow } from '../../data/repos/base'
import { makeProfile, makeSession, makeSetLog } from '../../test/factories'
import { openTestDb, resetTestDb } from '../fichas/testkit'
import { ProgressoPage } from './ProgressoPage'

let db: KataDb
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(async () => {
  vi.restoreAllMocks()
  await resetTestDb()
})

/** Uma sessão por dia (outubro); cada exercício recebe a série indicada. */
async function seedTrends(series: Record<string, [number, number][]>) {
  const n = Math.max(...Object.values(series).map((s) => s.length))
  for (let i = 0; i < n; i++) {
    const day = `2026-10-${String(i + 1).padStart(2, '0')}`
    const s = makeSession({ localDate: day, startedAt: `${day}T10:00:00Z`, finishedAt: `${day}T11:00:00Z`, letter: 'A', complete: false })
    await saveRow(db, 'sessions', s)
    for (const [name, sets] of Object.entries(series)) {
      const v = sets[i]
      if (!v) continue
      await saveRow(db, 'setLogs', makeSetLog({ sessionId: s.id, exerciseRef: `lib:${name}`, exerciseName: name, weightKg: v[0], reps: v[1] }))
    }
  }
}

const rising = (start: number): [number, number][] => Array.from({ length: 8 }, (_, i) => [start + i * 2.5, 10])

function renderPage() {
  render(
    <DbContext.Provider value={db}>
      <ProgressoPage />
    </DbContext.Provider>,
  )
}

describe('Progresso', () => {
  it('sem exercícios com duas sessões: "Ainda sem treinos para comparar…" e a faixa no começo', async () => {
    renderPage()
    expect(await screen.findByText(/Ainda sem treinos para comparar/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Faixa branca · sem grau' })).toBeInTheDocument()
    expect(screen.getByText('Seu primeiro treino completo já conta.')).toBeInTheDocument()
  })

  it('frase do mês, faixa com "Faltam N treinos completos" e grupos', async () => {
    await seedTrends({
      'Supino reto': rising(50),
      Agachamento: rising(80),
      Remada: rising(60),
      Desenvolvimento: rising(30),
      'Leg press': [[180, 10], [180, 10], [178, 10], [175, 10], [170, 10], [168, 10], [165, 10], [160, 10]],
      Rosca: Array.from({ length: 8 }, () => [30, 10] as [number, number]),
    })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Você está mais forte que no mês passado' })).toBeInTheDocument()
    // 8 treinos incompletos = 4 pontos: branca, 2 graus, faltam 2 para o próximo
    expect(screen.getByRole('heading', { name: 'Faixa branca · 2 graus' })).toBeInTheDocument()
    expect(screen.getByText(/Faltam 2 treinos completos para o próximo grau/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Faixa branca, 2 graus' })).toBeInTheDocument()

    const grp = screen.getByText('Precisa de atenção').closest('.grp') as HTMLElement
    expect(within(grp).getByRole('button', { name: /Leg press.*Caiu\. Tire 10% da carga e suba de novo/ })).toBeInTheDocument()
    expect(within(grp).getByRole('button', { name: /Rosca.*Igual há 8 treinos\./ })).toBeInTheDocument()
    // Subindo: 3 primeiros e "Ver os outros 1"
    expect(within(grp).getAllByText(/· treino A/)).toHaveLength(3)
    await userEvent.click(within(grp).getByRole('button', { name: 'Ver os outros 1' }))
    expect(within(grp).getAllByText(/· treino A/)).toHaveLength(4)
    await userEvent.click(within(grp).getByRole('button', { name: 'Mostrar menos' }))
    expect(within(grp).getAllByText(/· treino A/)).toHaveLength(3)
  })

  it('"Igual" abre e fecha', async () => {
    await seedTrends({ Supino: rising(50), Puxada: Array.from({ length: 2 }, () => [60, 10] as [number, number]) })
    renderPage()
    const igual = await screen.findByRole('button', { name: /^Igual/ })
    expect(igual).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: /^Puxada/ })).toBeNull()
    await userEvent.click(igual)
    expect(screen.getByRole('button', { name: /^Puxada/ })).toBeInTheDocument()
    await userEvent.click(igual)
    expect(screen.queryByRole('button', { name: /^Puxada/ })).toBeNull()
  })

  it('tocar num exercício mostra o recorde, o 1RM e a curva; "Como funciona" explica a faixa', async () => {
    await seedTrends({ 'Supino reto': rising(50) })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /^Supino reto/ }))
    const sheet = screen.getByRole('dialog', { name: 'Supino reto' })
    expect(sheet).toHaveTextContent('Recorde: 67,5×10 · 1RM estimado 90 kg')
    expect(within(sheet).getByRole('img', { name: /1RM estimado nas últimas 8 sessões/ })).toBeInTheDocument()
    expect(sheet).toHaveTextContent('Subindo. Siga a meta do app.')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: /Sua faixa/ }))
    const info = screen.getByRole('dialog', { name: 'Como a faixa funciona' })
    expect(info).toHaveTextContent('Branca · você')
    expect(info).toHaveTextContent('Preta240 pontos')
  })

  it('primeira visita: dicas com dados de exemplo; ao terminar, volta aos dados reais', async () => {
    await saveRow(db, 'profiles', makeProfile({ tipsSeen: [] }))
    renderPage()
    expect(await screen.findByText('Exemplo do tutorial. Seus dados aparecem depois.')).toBeInTheDocument()
    const tip = await screen.findByRole('dialog', { name: 'Dica' })
    expect(tip).toHaveTextContent('Estes são dados de exemplo, só para mostrar a tela.')
    for (let i = 0; i < 3; i++) await userEvent.click(within(screen.getByRole('dialog', { name: 'Dica' })).getByRole('button', { name: 'Próxima' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Dica' })).getByRole('button', { name: 'Entendi' }))
    await waitFor(() => expect(screen.queryByText('Exemplo do tutorial. Seus dados aparecem depois.')).toBeNull())
    expect(screen.getByText(/Ainda sem treinos para comparar/)).toBeInTheDocument()
  })

  it('falha ao carregar mostra a mensagem com "Tentar novamente"', async () => {
    const spy = vi.spyOn(db.sessions, 'filter').mockImplementation(() => {
      throw new Error('banco travado')
    })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar' })).toBeInTheDocument()
    spy.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText(/Ainda sem treinos para comparar/)).toBeInTheDocument()
  })
})
