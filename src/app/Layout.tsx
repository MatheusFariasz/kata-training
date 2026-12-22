import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LiveRegion } from '../ui/announce'
import { CraneHost } from '../ui/Crane'
import { LeavesHost } from '../ui/Leaves'
import { ToastHost } from '../ui/Toast'
import { WaveCoverHost } from '../ui/WaveCover'
import { showsTabs } from './guards'
import { InstallPrompt } from './InstallPrompt'
import { ThemeSync } from './ThemeSync'
import { RouteTitle } from './titles'
import { UpdatePrompt } from './UpdatePrompt'
import './layout.css'

const TABS = [
  {
    to: '/',
    label: 'Início',
    icon: (
      <>
        <path d="M3 11 12 4l9 7" />
        <path d="M5.5 9.5V20h13V9.5" />
        <path d="M10 20v-6h4v6" />
      </>
    ),
  },
  {
    to: '/fichas',
    label: 'Fichas',
    icon: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2.8h6V4" />
        <path d="M8.5 10h7M8.5 14h7M8.5 18h4" />
      </>
    ),
  },
  {
    to: '/progresso',
    label: 'Progresso',
    icon: (
      <>
        <path d="M3 20h18" />
        <path d="M4 16l5-5 4 3 7-8" />
        <path d="M15 6h5v5" />
      </>
    ),
  },
  {
    to: '/historico',
    label: 'Histórico',
    icon: (
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
        <circle cx="12" cy="15" r="1.6" />
      </>
    ),
  },
  {
    to: '/pessoal',
    label: 'Pessoal',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5" />
      </>
    ),
  },
]

/** Faixa de ondas no topo, conteúdo e as 5 abas (somem no treino, FR-006). */
export function Layout() {
  const { pathname } = useLocation()
  const tabs = showsTabs(pathname)
  return (
    <div className="app">
      <div className="bandtop" aria-hidden="true" />
      <main className="main">
        <Outlet />
      </main>
      {tabs && (
        <nav className="tabs" aria-label="Seções" data-tip="abas">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === '/'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {t.icon}
              </svg>
              {t.label}
            </NavLink>
          ))}
        </nav>
      )}
      <RouteTitle />
      <LiveRegion />
      <ThemeSync />
      <UpdatePrompt />
      <InstallPrompt />
      <ToastHost />
      <WaveCoverHost />
      <LeavesHost />
      <CraneHost />
    </div>
  )
}
