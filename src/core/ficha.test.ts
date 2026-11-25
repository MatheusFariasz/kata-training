import { describe, expect, it } from 'vitest'
import { makeFicha, makeFichaExercise, makeTreino, USER_A } from '../test/factories'
import {
  canDeleteTreino,
  clampExercise,
  copyFicha,
  firstUnusedColor,
  fmtKg,
  formatSince,
  fichaLine,
  nextTreino,
  positionsAfterDelete,
  ruleSentence,
  validName,
} from './ficha'

describe('letra e posição', () => {
  it('novo treino nasce na próxima posição com a primeira cor não usada', () => {
    const ts = [makeTreino({ position: 0, color: 'anil' }), makeTreino({ position: 1, color: 'pinheiro' })]
    expect(nextTreino(ts)).toEqual({ position: 2, letter: 'C', color: 'vermelhao' })
  })

  it('não passa de 6 treinos', () => {
    const ts = [0, 1, 2, 3, 4, 5].map((position) => makeTreino({ position }))
    expect(nextTreino(ts)).toBeNull()
  })

  it('com as 6 cores usadas, volta para a primeira', () => {
    expect(firstUnusedColor(['anil', 'vermelhao', 'pinheiro', 'ocre', 'ameixa', 'sumi'])).toBe('anil')
    expect(firstUnusedColor([])).toBe('anil')
  })

  it('excluir reposiciona os seguintes (a letra acompanha)', () => {
    const a = makeTreino({ position: 0 })
    const b = makeTreino({ position: 1 })
    const c = makeTreino({ position: 2 })
    expect(positionsAfterDelete([c, a, b], b.id)).toEqual([{ id: c.id, position: 1 }])
    expect(positionsAfterDelete([a, b, c], c.id)).toEqual([])
  })

  it('não deixa excluir o último treino', () => {
    expect(canDeleteTreino([makeTreino()])).toBe(false)
    expect(canDeleteTreino([makeTreino(), makeTreino({ position: 1 })])).toBe(true)
  })
})

describe('copiar ficha', () => {
  it('copia treinos e exercícios com ids novos e o mesmo exercise_ref', () => {
    const f = makeFicha({ name: 'Hipertrofia', isActive: true })
    const t = makeTreino({ fichaId: f.id, position: 1, name: 'Costas', color: 'ocre' })
    const e = makeFichaExercise({ treinoId: t.id, exerciseRef: 'custom:abc', name: 'Remada minha', sets: 4, note: 'banco 3' })
    let n = 0
    const out = copyFicha({ treinos: [t], exercises: [e] }, {
      userId: USER_A,
      name: 'Hipertrofia 2',
      today: '2026-11-24',
      newId: () => `id-${++n}`,
      now: '2026-11-24T10:00:00.000Z',
    })
    expect(out.ficha).toMatchObject({ id: 'id-1', name: 'Hipertrofia 2', startedOn: '2026-11-24', isActive: true, userId: USER_A })
    expect(out.treinos).toEqual([
      expect.objectContaining({ id: 'id-2', fichaId: 'id-1', position: 1, name: 'Costas', color: 'ocre', deletedAt: null }),
    ])
    expect(out.exercises).toEqual([
      expect.objectContaining({ id: 'id-3', treinoId: 'id-2', exerciseRef: 'custom:abc', name: 'Remada minha', sets: 4, note: 'banco 3' }),
    ])
  })

  it('ignora treinos e exercícios apagados', () => {
    const t = makeTreino()
    const gone = makeTreino({ deletedAt: '2026-11-02T00:00:00.000Z' })
    const e = makeFichaExercise({ treinoId: t.id, deletedAt: '2026-11-02T00:00:00.000Z' })
    const out = copyFicha({ treinos: [t, gone], exercises: [e] }, { userId: USER_A, name: 'X', today: '2026-11-24' })
    expect(out.treinos).toHaveLength(1)
    expect(out.exercises).toHaveLength(0)
  })
})

describe('regra do exercício', () => {
  it('explica a regra em uma frase', () => {
    expect(ruleSentence({ sets: 3, repMin: 8, repMax: 12, loadStep: 2.5 })).toBe(
      'Faça 3 séries de 8 a 12 reps. Chegou em 12? Na próxima vez a carga sobe 2,5 kg e você volta para 8.',
    )
  })

  it('mantém séries 1–10, reps 1–50 e mínimo ≤ máximo', () => {
    expect(clampExercise({ sets: 11, repMin: 0, repMax: 60 })).toEqual({ sets: 10, repMin: 1, repMax: 50 })
    expect(clampExercise({ sets: 0, repMin: 13, repMax: 12 }, 'repMin')).toEqual({ sets: 1, repMin: 13, repMax: 13 })
    expect(clampExercise({ sets: 3, repMin: 13, repMax: 12 }, 'repMax')).toEqual({ sets: 3, repMin: 12, repMax: 12 })
  })
})

describe('textos', () => {
  it('"desde nov 2026 · 3 treinos · 1 guardada"', () => {
    expect(formatSince('2026-11-05')).toBe('nov 2026')
    expect(fichaLine('2026-11-05', 3, 1)).toBe('desde nov 2026 · 3 treinos · 1 guardada')
    expect(fichaLine('2026-03-01', 1, 0)).toBe('desde mar 2026 · 1 treino · 0 guardadas')
  })

  it('número em kg no jeito brasileiro', () => {
    expect(fmtKg(2.5)).toBe('2,5')
    expect(fmtKg(10)).toBe('10')
  })

  it('nome com 1 a N caracteres, sem espaços sobrando', () => {
    expect(validName('  Costas  ', 40)).toBe('Costas')
    expect(validName('   ', 40)).toBeNull()
    expect(validName('x'.repeat(41), 40)).toBeNull()
  })
})
