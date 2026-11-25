// Uma folha de bordo atravessa o Início uma vez por dia (US6, cenário 5).
import { useEffect } from 'react'
import { localDate } from '../../core/ficha'
import { driftLeaves } from '../../ui/Leaves'

const KEY = 'kata-leaf-day'

export function LeafDrift() {
  useEffect(() => {
    const today = localDate()
    try {
      if (localStorage.getItem(KEY) === today) return
      localStorage.setItem(KEY, today)
    } catch {
      return
    }
    const t = setTimeout(driftLeaves, 500)
    return () => clearTimeout(t)
  }, [])
  return null
}
