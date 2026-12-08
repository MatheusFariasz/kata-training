// Rotas e guardas (contracts/routes.md). As telas de cada história entram no lugar dos marcadores.
import { useContext, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation, type RouteObject } from 'react-router-dom'
import { ContaPage } from '../features/entrada/ContaPage'
import { NovaSenhaPage } from '../features/entrada/NovaSenhaPage'
import { PerguntasPage } from '../features/entrada/PerguntasPage'
import { PrimeiraFichaPage } from '../features/entrada/PrimeiraFichaPage'
import { FichasPage } from '../features/fichas/FichasPage'
import { TreinoDetail } from '../features/fichas/TreinoDetail'
import { InicioPage } from '../features/inicio/InicioPage'
import { ExerciseScreen } from '../features/treino/ExerciseScreen'
import { SummaryPage } from '../features/treino/SummaryPage'
import { TreinoShell } from '../features/treino/TreinoShell'
import { WorkoutList } from '../features/treino/WorkoutList'
import { GuardContext } from './GuardContext'
import { guard } from './guards'
import { Layout } from './Layout'

export { GuardContext }

function Splash() {
  return (
    <div className="splash" role="status" aria-label="Carregando">
      <span className="lbl">Kata</span>
    </div>
  )
}

export function Guarded() {
  const state = useContext(GuardContext)
  const { pathname } = useLocation()
  const g = guard(pathname, state)
  if ('wait' in g) return <Splash />
  if ('to' in g) return <Navigate to={g.to} replace />
  return <Outlet />
}

/** Marcador de tela ainda não construída (cada história substitui o seu). */
export function Placeholder({ title }: { title: string }): ReactNode {
  return (
    <div className="page">
      <div className="ptop">
        <h1>{title}</h1>
      </div>
    </div>
  )
}

const historico = () => import('../features/historico/HistoricoPage').then((m) => ({ Component: m.HistoricoPage }))

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        element: <Guarded />,
        children: [
          { path: '/entrar', element: <ContaPage /> },
          { path: '/nova-senha', element: <NovaSenhaPage /> },
          { path: '/primeira-ficha', element: <PrimeiraFichaPage /> },
          { path: '/primeira-ficha/perguntas/:n', element: <PerguntasPage /> },
          { path: '/', element: <InicioPage /> },
          { path: '/fichas', element: <FichasPage /> },
          { path: '/fichas/:treinoId', element: <TreinoDetail /> },
          // Telas fora do caminho do treino vêm em arquivos à parte (T140); o service worker guarda todas.
          { path: '/progresso', lazy: () => import('../features/progresso/ProgressoPage').then((m) => ({ Component: m.ProgressoPage })) },
          { path: '/historico', lazy: historico },
          { path: '/historico/:mes', lazy: historico },
          { path: '/pessoal', lazy: () => import('../features/pessoal/PessoalPage').then((m) => ({ Component: m.PessoalPage })) },
          {
            element: <TreinoShell />,
            children: [
              { path: '/treino', element: <WorkoutList /> },
              { path: '/treino/resumo', element: <SummaryPage /> },
              { path: '/treino/:fichaExerciseId', element: <ExerciseScreen /> },
            ],
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]

export const createAppRouter = () => createBrowserRouter(routes)
