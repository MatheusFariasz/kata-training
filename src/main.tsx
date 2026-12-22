import '@fontsource/shippori-mincho/latin-700.css'
import '@fontsource/shippori-mincho/latin-800.css'
import '@fontsource/zen-kaku-gothic-new/latin-500.css'
import '@fontsource/zen-kaku-gothic-new/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './ui/tokens.css'
import './ui/base.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { DbContext } from './app/DbContext'
import { createAppRouter, GuardContext } from './app/router'
import { startApp, useAuthState, useGuardState } from './app/session'
import { currentDb } from './data/db'
import { watchInstall } from './app/installState'
import { startUpdates } from './app/updateState'
import { registerSW } from 'virtual:pwa-register'
import { watchPatterns } from './ui/patterns'
import { applyTextSize, savedTextSize } from './ui/textSize'
import { applyTheme, savedTheme } from './ui/theme'

applyTheme(savedTheme())
applyTextSize(savedTextSize())
watchPatterns()
watchInstall()
startUpdates(registerSW)
const router = createAppRouter()

function App() {
  const state = useGuardState()
  const { status, userId } = useAuthState()
  const db = status === 'signedIn' ? currentDb() : null
  return (
    <DbContext.Provider value={db?.userId === userId ? db : null}>
      <GuardContext.Provider value={state}>
        <RouterProvider router={router} />
      </GuardContext.Provider>
    </DbContext.Provider>
  )
}

void startApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
