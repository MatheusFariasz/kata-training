// As guardas leem o estado daqui; o app passa o real, os testes passam um falso.
import { createContext } from 'react'
import type { GuardState } from './guards'

export const GuardContext = createContext<GuardState>({ status: 'loading', hasFicha: null, inProgress: null })
