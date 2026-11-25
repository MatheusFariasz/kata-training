// "Ficha pronta" (FR-003, US5 cenário 4): 3 respostas viram uma ficha completa.
// Os exercícios vêm da biblioteca; sem histórico, cada um começa como "primeira vez".
import { LIBRARY } from './library'
import { TREINO_COLORS, type ExerciseRef, type LoadStep, type TreinoColor } from './types'

export const DIAS = [2, 3, 4, 5] as const
export const OBJETIVOS = ['Hipertrofia', 'Força', 'Resistência'] as const
export const EXPERIENCIAS = ['Começando agora', 'De 6 meses a 2 anos', 'Mais de 2 anos'] as const

export interface Respostas {
  dias: (typeof DIAS)[number]
  objetivo: (typeof OBJETIVOS)[number]
  experiencia: (typeof EXPERIENCIAS)[number]
}

const GRUPOS = {
  sup: ['Superiores', ['Supino reto', 'Remada curvada', 'Desenvolvimento', 'Puxada frontal', 'Rosca direta']],
  inf: ['Inferiores', ['Agachamento', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha em pé']],
  pt: ['Peito, ombro e tríceps', ['Supino reto', 'Supino inclinado', 'Desenvolvimento', 'Elevação lateral', 'Tríceps corda']],
  cb: ['Costas e bíceps', ['Puxada frontal', 'Remada curvada', 'Remada baixa', 'Rosca direta', 'Rosca martelo']],
  pe: ['Pernas', ['Agachamento', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha em pé']],
  om: ['Ombros e abdômen', ['Desenvolvimento', 'Elevação lateral', 'Crucifixo inverso', 'Abdominal', 'Prancha']],
  br: ['Braços', ['Rosca direta', 'Tríceps testa', 'Rosca martelo', 'Tríceps corda', 'Rosca concentrada']],
} as const satisfies Record<string, readonly [string, readonly string[]]>

const DIVISAO: Record<Respostas['dias'], (keyof typeof GRUPOS)[]> = {
  2: ['sup', 'inf'],
  3: ['pt', 'cb', 'pe'],
  4: ['pt', 'cb', 'pe', 'om'],
  5: ['pt', 'cb', 'pe', 'om', 'br'],
}

const REGRA: Record<Respostas['objetivo'], [sets: number, repMin: number, repMax: number]> = {
  Força: [5, 3, 5],
  Hipertrofia: [3, 8, 12],
  Resistência: [3, 12, 15],
}

const QUANTOS: Record<Respostas['experiencia'], number> = { 'Começando agora': 3, 'De 6 meses a 2 anos': 4, 'Mais de 2 anos': 5 }

const BY_NAME = new Map(LIBRARY.map((e) => [e.name, e]))

export interface FichaProntaExercise {
  ref: ExerciseRef
  name: string
  sets: number
  repMin: number
  repMax: number
  loadStep: LoadStep
}

export interface FichaPronta {
  name: string
  treinos: { name: string; color: TreinoColor; exercises: FichaProntaExercise[] }[]
}

export function fichaPronta(r: Respostas): FichaPronta {
  const [sets, repMin, repMax] = REGRA[r.objetivo]
  return {
    name: r.objetivo,
    treinos: DIVISAO[r.dias].map((g, i) => {
      const [name, nomes] = GRUPOS[g]
      return {
        name,
        color: TREINO_COLORS[i],
        exercises: nomes.slice(0, QUANTOS[r.experiencia]).map((n) => {
          const lib = BY_NAME.get(n)
          if (!lib) throw new Error(`Exercício fora da biblioteca: ${n}`)
          return { ref: `lib:${lib.slug}` as ExerciseRef, name: lib.name, sets, repMin, repMax, loadStep: 2.5 as LoadStep }
        }),
      }
    }),
  }
}
