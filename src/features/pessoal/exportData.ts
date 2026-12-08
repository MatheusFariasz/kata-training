// Exportar meus dados (FR-051, contracts/csv-export.md): baixa antes o que faltar da nuvem e salva o CSV.
import { syncNow } from '../../app/session'
import { exportFileName, toCsv } from '../../core/csv'
import { localDate } from '../../core/ficha'
import type { KataDb } from '../../data/db'

/** Espera a sincronização no máximo isto; sem rede, exporta o que está no aparelho. */
const SYNC_WAIT_MS = 5000

export async function exportCsv(db: KataDb): Promise<void> {
  await Promise.race([Promise.resolve(syncNow()).catch(() => undefined), new Promise((r) => setTimeout(r, SYNC_WAIT_MS))])
  const [sessions, logs, fichas] = await Promise.all([db.sessions.toArray(), db.setLogs.toArray(), db.fichas.toArray()])
  const blob = new Blob([toCsv(sessions, logs, fichas)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFileName(localDate())
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
