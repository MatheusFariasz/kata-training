import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { LiveRegion } from '../ui/announce'
import { usePageTitle } from '../ui/usePageTitle'
import { RouteTitle, titleFor } from './titles'

describe('título de cada tela (FR-021)', () => {
  it('cada rota fixa tem o seu; as de nome próprio cuidam de si', () => {
    const list = ['/', '/fichas', '/progresso', '/historico', '/pessoal', '/treino', '/treino/resumo', '/historico/editar/x', '/entrar', '/nova-senha', '/primeira-ficha']
    const titles = list.map(titleFor)
    expect(titles.every(Boolean)).toBe(true)
    expect(new Set(titles).size).toBe(list.length)
    expect(titleFor('/historico/2026-11')).toBe('Histórico')
    expect(titleFor('/treino/abc')).toBeNull()
    expect(titleFor('/fichas/abc')).toBeNull()
  })

  it('anuncia ao mudar de tela, não ao abrir o app', async () => {
    function Ex() {
      usePageTitle('Supino reto')
      return null
    }
    const router = createMemoryRouter(
      [{ element: <><RouteTitle /><LiveRegion /><main><Outlet /></main></>, children: [{ path: '/', element: <p>x</p> }, { path: '/fichas', element: <p>y</p> }, { path: '/treino/:id', element: <Ex /> }] }],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)
    expect(document.title).toBe('Início · Kata')
    expect(screen.getByTestId('live')).toHaveTextContent('')
    await act(() => router.navigate('/fichas'))
    expect(document.title).toBe('Fichas · Kata')
    expect(screen.getByTestId('live')).toHaveTextContent('Fichas')
    expect(screen.getByRole('main')).toHaveFocus()
    await act(() => router.navigate('/treino/1'))
    expect(document.title).toBe('Supino reto · Kata')
    expect(screen.getByTestId('live')).toHaveTextContent('Supino reto')
  })
})
