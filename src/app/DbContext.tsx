// O banco da conta aberta para as telas. O app passa o real; os testes passam um de teste.
import { createContext, useContext } from 'react'
import type { KataDb } from '../data/db'

export const DbContext = createContext<KataDb | null>(null)

/** As telas com conta só aparecem depois que o banco abriu (guardas das rotas). */
export function useDb(): KataDb {
  const db = useContext(DbContext)
  if (!db) throw new Error('Banco da conta não está aberto')
  return db
}
