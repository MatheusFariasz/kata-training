// Biblioteca de exercícios embutida no app (research R8). Funciona sem internet.
// O slug é a chave do recorde e da "última vez" (`lib:<slug>`): ao renomear um exercício,
// fixe o slug antigo no terceiro campo para não quebrar o histórico de ninguém.
import type { ExerciseRef, Muscle } from './types'

export interface LibraryExercise {
  slug: string
  name: string
  muscles: Muscle[]
}

/** Um exercício como aparece na busca: da biblioteca ou próprio da pessoa. */
export interface ExerciseOption {
  ref: ExerciseRef
  name: string
  muscles: Muscle[]
  custom: boolean
}

export interface CustomExerciseLike {
  id: string
  name: string
  muscles: Muscle[]
}

/** Minúsculas, sem acento e sem espaços repetidos. */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

const slugify = (s: string): string => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

type Entry = [name: string, muscles: Muscle[], slug?: string]

const DATA: Entry[] = [
  // Peito
  ['Supino reto', ['peito', 'tri']],
  ['Supino reto com halteres', ['peito', 'tri']],
  ['Supino inclinado', ['peito', 'ombro']],
  ['Supino inclinado com halteres', ['peito', 'ombro']],
  ['Supino declinado', ['peito', 'tri']],
  ['Supino máquina', ['peito', 'tri']],
  ['Supino no Smith', ['peito', 'tri']],
  ['Crucifixo reto', ['peito']],
  ['Crucifixo inclinado', ['peito', 'ombro']],
  ['Crucifixo máquina', ['peito']],
  ['Crossover', ['peito']],
  ['Crossover baixo', ['peito']],
  ['Flexão', ['peito', 'tri']],
  ['Flexão inclinada', ['peito', 'tri']],
  ['Flexão diamante', ['tri', 'peito']],
  ['Paralelas', ['peito', 'tri']],
  ['Pullover', ['peito', 'costas']],
  // Costas
  ['Puxada frontal', ['costas', 'bi']],
  ['Puxada supinada', ['costas', 'bi']],
  ['Puxada triângulo', ['costas', 'bi']],
  ['Puxada com braços estendidos', ['costas']],
  ['Barra fixa', ['costas', 'bi']],
  ['Barra fixa supinada', ['costas', 'bi']],
  ['Barra fixa assistida', ['costas', 'bi']],
  ['Remada curvada', ['costas', 'bi']],
  ['Remada curvada supinada', ['costas', 'bi']],
  ['Remada baixa', ['costas', 'bi']],
  ['Remada unilateral', ['costas', 'bi']],
  ['Remada cavalinho', ['costas', 'bi']],
  ['Remada máquina', ['costas', 'bi']],
  ['Remada alta', ['ombro', 'costas']],
  ['Remada invertida', ['costas', 'bi']],
  ['Levantamento terra', ['post', 'glu', 'costas']],
  ['Levantamento terra sumô', ['glu', 'quad', 'post']],
  ['Rack pull', ['costas', 'glu']],
  ['Hiperextensão lombar', ['costas', 'glu']],
  ['Bom dia', ['post', 'costas']],
  ['Encolhimento', ['costas']],
  ['Encolhimento com halteres', ['costas']],
  // Ombros
  ['Desenvolvimento', ['ombro', 'tri']],
  ['Desenvolvimento com halteres', ['ombro', 'tri']],
  ['Desenvolvimento máquina', ['ombro', 'tri']],
  ['Desenvolvimento Arnold', ['ombro', 'tri']],
  ['Desenvolvimento militar em pé', ['ombro', 'tri']],
  ['Elevação lateral', ['ombro']],
  ['Elevação lateral no cabo', ['ombro']],
  ['Elevação lateral máquina', ['ombro']],
  ['Elevação frontal', ['ombro']],
  ['Crucifixo inverso', ['ombro', 'costas']],
  ['Crucifixo inverso máquina', ['ombro', 'costas']],
  ['Face pull', ['ombro', 'costas']],
  // Bíceps
  ['Rosca direta', ['bi']],
  ['Rosca direta barra W', ['bi']],
  ['Rosca alternada', ['bi']],
  ['Rosca martelo', ['bi']],
  ['Rosca concentrada', ['bi']],
  ['Rosca Scott', ['bi']],
  ['Rosca Scott máquina', ['bi']],
  ['Rosca inclinada', ['bi']],
  ['Rosca no cabo', ['bi']],
  ['Rosca inversa', ['bi']],
  ['Rosca 21', ['bi']],
  // Tríceps
  ['Tríceps corda', ['tri']],
  ['Tríceps pulley', ['tri']],
  ['Tríceps testa', ['tri']],
  ['Tríceps francês', ['tri']],
  ['Tríceps coice', ['tri']],
  ['Tríceps banco', ['tri']],
  ['Tríceps unilateral no cabo', ['tri']],
  ['Tríceps máquina', ['tri']],
  ['Supino fechado', ['tri', 'peito']],
  // Quadríceps e glúteos
  ['Agachamento', ['quad', 'glu']],
  ['Agachamento frontal', ['quad', 'glu']],
  ['Agachamento no Smith', ['quad', 'glu']],
  ['Agachamento goblet', ['quad', 'glu']],
  ['Agachamento búlgaro', ['quad', 'glu']],
  ['Agachamento sumô', ['glu', 'quad']],
  ['Agachamento hack', ['quad', 'glu']],
  ['Agachamento livre sem peso', ['quad', 'glu']],
  ['Leg press', ['quad', 'glu']],
  ['Leg press 45°', ['quad', 'glu'], 'leg-press-45'],
  ['Leg press horizontal', ['quad', 'glu']],
  ['Cadeira extensora', ['quad']],
  ['Afundo', ['quad', 'glu']],
  ['Passada', ['quad', 'glu']],
  ['Subida no banco', ['quad', 'glu']],
  ['Sissy squat', ['quad']],
  ['Elevação pélvica', ['glu', 'post']],
  ['Ponte de glúteo', ['glu']],
  ['Glúteo no cabo', ['glu']],
  ['Glúteo máquina', ['glu']],
  ['Cadeira abdutora', ['glu']],
  ['Cadeira adutora', ['quad']],
  // Posterior
  ['Mesa flexora', ['post']],
  ['Cadeira flexora', ['post']],
  ['Flexora em pé', ['post']],
  ['Stiff', ['post', 'glu']],
  ['Stiff com halteres', ['post', 'glu']],
  ['Levantamento terra romeno', ['post', 'glu']],
  ['Flexão nórdica', ['post']],
  // Panturrilha
  ['Panturrilha em pé', ['pant']],
  ['Panturrilha sentado', ['pant']],
  ['Panturrilha no leg press', ['pant']],
  ['Panturrilha unilateral', ['pant']],
  ['Panturrilha no Smith', ['pant']],
  // Abdômen
  ['Abdominal', ['abs']],
  ['Abdominal infra', ['abs']],
  ['Abdominal na polia', ['abs']],
  ['Abdominal máquina', ['abs']],
  ['Abdominal oblíquo', ['abs']],
  ['Abdominal bicicleta', ['abs']],
  ['Prancha', ['abs']],
  ['Prancha lateral', ['abs']],
  ['Elevação de pernas', ['abs']],
  ['Elevação de pernas na barra', ['abs']],
  ['Roda abdominal', ['abs']],
  ['Russian twist', ['abs']],
  ['Dead bug', ['abs']],
  ['Pallof press', ['abs']],
  // Corpo inteiro e outros
  ['Kettlebell swing', ['glu', 'post']],
  ['Arremesso', ['quad', 'glu', 'ombro']],
  ['Arranco', ['quad', 'glu', 'ombro']],
  ['Burpee', ['quad', 'peito']],
  ['Farmer walk', ['costas', 'abs']],
  ['Mergulho no banco', ['tri']],
]

export const LIBRARY: readonly LibraryExercise[] = DATA.map(([name, muscles, slug]) => ({
  slug: slug ?? slugify(name),
  name,
  muscles,
}))

const BY_REF = new Map<string, LibraryExercise>(LIBRARY.map((e) => [`lib:${e.slug}`, e]))

export const findByRef = (ref: string): LibraryExercise | undefined => BY_REF.get(ref)

const LIB_OPTIONS: ExerciseOption[] = LIBRARY.map((e) => ({
  ref: `lib:${e.slug}`,
  name: e.name,
  muscles: e.muscles,
  custom: false,
}))

/**
 * Busca por trecho, sem acento e sem maiúsculas; todas as palavras precisam aparecer.
 * Os próprios exercícios da pessoa entram junto. Nomes que começam pela busca vêm primeiro.
 */
export function searchExercises(query: string, custom: readonly CustomExerciseLike[] = []): ExerciseOption[] {
  const all = [
    ...custom.map<ExerciseOption>((c) => ({ ref: `custom:${c.id}`, name: c.name, muscles: c.muscles, custom: true })),
    ...LIB_OPTIONS,
  ]
  const q = normalize(query)
  const byName = (a: ExerciseOption, b: ExerciseOption) => a.name.localeCompare(b.name, 'pt-BR')
  if (!q) return all.sort(byName)
  const words = q.split(' ')
  return all
    .map((o) => ({ o, n: normalize(o.name) }))
    .filter(({ n }) => words.every((w) => n.includes(w)))
    .sort((a, b) => Number(b.n.startsWith(q)) - Number(a.n.startsWith(q)) || byName(a.o, b.o))
    .map(({ o }) => o)
}

/** Nome a oferecer em "Criar exercício", ou null quando a busca está vazia ou o nome já existe. */
export function offerCreate(query: string, results: readonly ExerciseOption[]): string | null {
  const name = query.replace(/\s+/g, ' ').trim()
  if (!name) return null
  const n = normalize(name)
  return results.some((r) => normalize(r.name) === n) ? null : name
}
