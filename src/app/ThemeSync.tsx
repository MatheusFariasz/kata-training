// Mantém o tema do app igual ao do perfil (FR-050): muda na hora e vale em qualquer celular da conta.
import { useContext, useEffect } from 'react'
import { getProfile } from '../data/repos/profile'
import { useLiveQuery } from '../data/useLiveQuery'
import { setTheme } from '../ui/theme'
import { DbContext } from './DbContext'

export function ThemeSync() {
  const db = useContext(DbContext)
  const live = useLiveQuery(async () => (db ? ((await getProfile(db))?.theme ?? null) : null), [db])
  const theme = live.status === 'ok' ? live.data : null
  useEffect(() => {
    if (theme) setTheme(theme)
  }, [theme])
  return null
}
