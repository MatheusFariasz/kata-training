// Exportar dados (contracts/csv-export.md): uma linha por série de treinos concluídos, UTF-8 com BOM,
// separador ";", decimal com vírgula, linhas terminadas em CRLF (abre certo no Excel).
import type { Energy, Ficha, PainSpot, Session, SetLog } from './types'

export const CSV_HEADER = ['data', 'ficha', 'treino', 'exercicio', 'serie', 'carga_kg', 'reps', 'aquecimento', 'recorde', 'esforco', 'energia', 'dor', 'nota']

const BOM = '﻿'
const EOL = '\r\n'

const ENERGY: Record<Energy, string> = { cansado: 'Cansado', normal: 'Normal', disposto: 'Disposto' }
const PAIN: Record<PainSpot, string> = { ombro: 'Ombro', cotovelo: 'Cotovelo', lombar: 'Lombar', joelho: 'Joelho', outra: 'Outra' }

const num = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
const quote = (s: string) => `"${s.replace(/"/g, '""')}"`
/** Texto livre entre aspas só quando precisa (tem ;, aspas ou quebra de linha). */
const text = (s: string) => (/[;"\r\n]/.test(s) ? quote(s) : s)

export function exportFileName(today: string): string {
  return `kata-treinos-${today}.csv`
}

export function toCsv(sessions: readonly Session[], logs: readonly SetLog[], fichas: readonly Ficha[]): string {
  const fichaName = new Map(fichas.map((f) => [f.id, f.name]))
  const done = sessions
    .filter((s) => s.status === 'done' && !s.deletedAt)
    .sort((a, b) => a.localDate.localeCompare(b.localDate) || a.startedAt.localeCompare(b.startedAt))
  const lines = [CSV_HEADER.join(';')]
  for (const s of done) {
    const mine = logs.filter((l) => l.sessionId === s.id && !l.deletedAt)
    // Exercícios na ordem em que foram feitos; dentro de cada um, pela posição
    const firstAt = new Map<string, string>()
    for (const l of mine) if (!firstAt.has(l.fichaExerciseId) || l.loggedAt < firstAt.get(l.fichaExerciseId)!) firstAt.set(l.fichaExerciseId, l.loggedAt)
    mine.sort((a, b) => firstAt.get(a.fichaExerciseId)!.localeCompare(firstAt.get(b.fichaExerciseId)!) || a.position - b.position)
    const count = new Map<string, { work: number; warm: number }>()
    const pain = s.pain === null ? '' : s.pain.length ? s.pain.map((p) => PAIN[p]).join(', ') : 'Nenhuma'
    for (const l of mine) {
      const c = count.get(l.fichaExerciseId) ?? { work: 0, warm: 0 }
      const serie = l.isWarmup ? `aq${++c.warm}` : String(++c.work)
      count.set(l.fichaExerciseId, c)
      lines.push(
        [
          s.localDate,
          text(fichaName.get(s.fichaId) ?? ''),
          text(`${s.letter} · ${s.treinoName}`),
          text(l.exerciseName),
          serie,
          num(l.weightKg),
          String(l.reps),
          l.isWarmup ? 'sim' : 'nao',
          l.recordKind === 'planned' ? 'programado' : l.recordKind === 'surprise' ? 'surpresa' : '',
          s.effort === null ? '' : String(s.effort),
          s.energy ? ENERGY[s.energy] : '',
          text(pain),
          s.note ? quote(s.note) : '',
        ].join(';'),
      )
    }
  }
  return BOM + lines.join(EOL) + EOL
}
