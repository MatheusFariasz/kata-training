// As telas de entrada usam o login daqui; o app passa o real, os testes passam um com Supabase falso.
import { createContext, useContext } from 'react'
import type { Auth } from '../data/auth'
import { getAuth } from './session'

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  return useContext(AuthContext) ?? getAuth()
}
