// Mantém o tema e o tamanho do texto do app iguais aos do perfil (FR-050): muda na hora e vale em qualquer celular da conta.
import { useContext, useEffect } from 'react'
import { getProfile } from '../data/repos/profile'
import { useLiveQuery } from '../data/useLiveQuery'
import { setTextSize } from '../ui/textSize'
import { setTheme } from '../ui/theme'
import { DbContext } from './DbContext'

export function ThemeSync() {
  const db = useContext(DbContext)
  const live = useLiveQuery(async () => (db ? ((await getProfile(db))?.theme ?? null) : null), [db])
  const theme = live.status === 'ok' ? live.data : null
  useEffect(() => {
    if (theme) setTheme(theme)
  }, [theme])
  const size = useLiveQuery(async () => (db ? ((await getProfile(db))?.textSize ?? null) : null), [db])
  const text = size.status === 'ok' ? size.data : null
  useEffect(() => {
    if (text) setTextSize(text)
  }, [text])
  return null
}
