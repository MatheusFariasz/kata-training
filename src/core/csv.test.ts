import { describe, expect, it } from 'vitest'
import { makeFicha, makeSession, makeSetLog } from '../test/factories'
import { exportFileName, toCsv } from './csv'

const ficha = makeFicha({ name: 'Hipertrofia' })
const s1 = makeSession({
  fichaId: ficha.id, letter: 'A', treinoName: 'Peito e tríceps', localDate: '2026-11-20', startedAt: '2026-11-20T18:00:00Z',
  effort: 4, energy: 'disposto', pain: ['ombro', 'lombar'], note: 'Banco na marca "3"; pegada média',
})
const s2 = makeSession({
  fichaId: ficha.id, letter: 'B', treinoName: 'Costas; bíceps', localDate: '2026-11-22', startedAt: '2026-11-22T18:00:00Z',
  effort: null, energy: null, pain: [], note: null,
})
const skipped = makeSession({ fichaId: ficha.id, localDate: '2026-11-21', pain: null, effort: null, energy: null, note: null })
const running = makeSession({ fichaId: ficha.id, status: 'in_progress', localDate: '2026-11-23' })

const logs = [
  // supino: aquecimento e duas séries, uma delas recorde programado
  makeSetLog({ sessionId: s1.id, fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 0, weightKg: 30, reps: 10, isWarmup: true, loggedAt: '2026-11-20T18:01:00Z' }),
  makeSetLog({ sessionId: s1.id, fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 1, weightKg: 62.5, reps: 9, recordKind: 'planned', loggedAt: '2026-11-20T18:05:00Z' }),
  makeSetLog({ sessionId: s1.id, fichaExerciseId: 'sup', exerciseName: 'Supino reto', position: 2, weightKg: 60, reps: 8, loggedAt: '2026-11-20T18:08:00Z' }),
  makeSetLog({ sessionId: s1.id, fichaExerciseId: 'tri', exerciseName: 'Tríceps corda', position: 0, weightKg: 25, reps: 12, loggedAt: '2026-11-20T18:20:00Z' }),
  makeSetLog({ sessionId: s1.id, fichaExerciseId: 'tri', exerciseName: 'Tríceps corda', position: 1, weightKg: 25, reps: 11, deletedAt: '2026-11-20T18:21:00Z', loggedAt: '2026-11-20T18:21:00Z' }),
  makeSetLog({ sessionId: s2.id, fichaExerciseId: 'bar', exerciseName: 'Barra fixa', position: 0, weightKg: 0, reps: 12, recordKind: 'surprise', loggedAt: '2026-11-22T18:05:00Z' }),
  makeSetLog({ sessionId: running.id, fichaExerciseId: 'x', exerciseName: 'Não vai', position: 0, weightKg: 10, reps: 10 }),
]

const EXPECTED =
  '﻿' +
  [
    'data;ficha;treino;exercicio;serie;carga_kg;reps;aquecimento;recorde;esforco;energia;dor;nota',
    '2026-11-20;Hipertrofia;A · Peito e tríceps;Supino reto;aq1;30;10;sim;;4;Disposto;Ombro, Lombar;"Banco na marca ""3""; pegada média"',
    '2026-11-20;Hipertrofia;A · Peito e tríceps;Supino reto;1;62,5;9;nao;programado;4;Disposto;Ombro, Lombar;"Banco na marca ""3""; pegada média"',
    '2026-11-20;Hipertrofia;A · Peito e tríceps;Supino reto;2;60;8;nao;;4;Disposto;Ombro, Lombar;"Banco na marca ""3""; pegada média"',
    '2026-11-20;Hipertrofia;A · Peito e tríceps;Tríceps corda;1;25;12;nao;;4;Disposto;Ombro, Lombar;"Banco na marca ""3""; pegada média"',
    '2026-11-22;Hipertrofia;"B · Costas; bíceps";Barra fixa;1;0;12;nao;surpresa;;;Nenhuma;',
  ].join('\r\n') +
  '\r\n'

describe('exportar CSV', () => {
  it('bate byte a byte com o arquivo esperado', () => {
    const out = toCsv([s2, running, skipped, s1], logs, [ficha])
    expect(new TextEncoder().encode(out)).toEqual(new TextEncoder().encode(EXPECTED))
  })

  it('nome do arquivo', () => {
    expect(exportFileName('2026-11-25')).toBe('kata-treinos-2026-11-25.csv')
  })

  it('sem treinos: só o cabeçalho', () => {
    expect(toCsv([], [], [])).toBe('﻿data;ficha;treino;exercicio;serie;carga_kg;reps;aquecimento;recorde;esforco;energia;dor;nota\r\n')
  })
})
