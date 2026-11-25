import { describe, expect, it } from 'vitest'
import { LIBRARY, findByRef, normalize, offerCreate, searchExercises } from './library'
import { MUSCLES } from './types'

describe('LIBRARY', () => {
  it('tem cerca de 120 exercícios', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(110)
    expect(LIBRARY.length).toBeLessThanOrEqual(140)
  })

  it('slugs únicos, em minúsculas, sem acento e sem espaço', () => {
    const slugs = LIBRARY.map((e) => e.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('nomes únicos', () => {
    const names = LIBRARY.map((e) => normalize(e.name))
    expect(new Set(names).size).toBe(names.length)
  })

  it('cada exercício tem ao menos um grupo muscular válido', () => {
    for (const e of LIBRARY) {
      expect(e.muscles.length).toBeGreaterThan(0)
      for (const m of e.muscles) expect(MUSCLES).toContain(m)
    }
  })

  it('cobre todos os grupos musculares', () => {
    const used = new Set(LIBRARY.flatMap((e) => e.muscles))
    for (const m of MUSCLES) expect(used.has(m)).toBe(true)
  })

  it('contém os exercícios do protótipo', () => {
    const names = LIBRARY.map((e) => e.name)
    for (const n of ['Supino reto', 'Agachamento', 'Leg press', 'Puxada frontal', 'Rosca direta', 'Levantamento terra', 'Panturrilha em pé'])
      expect(names).toContain(n)
  })
})

describe('normalize', () => {
  it('tira acentos, maiúsculas e espaços das pontas', () => {
    expect(normalize('  Elevação LATERAL ')).toBe('elevacao lateral')
  })
})

describe('searchExercises', () => {
  it('acha por trecho, sem acento e sem maiúsculas', () => {
    const r = searchExercises('ELEVACAO')
    expect(r.map((e) => e.name)).toContain('Elevação lateral')
  })

  it('acha por trecho no meio do nome', () => {
    expect(searchExercises('martelo').map((e) => e.name)).toContain('Rosca martelo')
  })

  it('aceita palavras em qualquer ordem', () => {
    expect(searchExercises('reto supino').map((e) => e.name)).toContain('Supino reto')
  })

  it('nomes que começam pela busca vêm primeiro', () => {
    const r = searchExercises('supino')
    expect(r[0].name.startsWith('Supino')).toBe(true)
  })

  it('inclui os exercícios próprios da pessoa, com ref custom', () => {
    const custom = [{ id: '0b7f6f0e-8f3e-4a8b-9c34-2f1d1c9a7e11', name: 'Remada no banco do parque', muscles: ['costas' as const] }]
    const r = searchExercises('parque', custom)
    expect(r).toHaveLength(1)
    expect(r[0].ref).toBe('custom:0b7f6f0e-8f3e-4a8b-9c34-2f1d1c9a7e11')
  })

  it('busca vazia devolve a lista inteira em ordem alfabética', () => {
    const r = searchExercises('  ')
    expect(r).toHaveLength(LIBRARY.length)
    const names = r.map((e) => e.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'pt-BR')))
  })

  it('sem resultado devolve lista vazia', () => {
    expect(searchExercises('xyzabc')).toEqual([])
  })
})

describe('offerCreate', () => {
  it('sem resultado oferece criar com o nome digitado', () => {
    expect(offerCreate('Remada no banco', [])).toBe('Remada no banco')
  })

  it('oferece criar quando nenhum resultado tem exatamente o nome digitado', () => {
    expect(offerCreate('Supino', searchExercises('Supino'))).toBe('Supino')
  })

  it('não oferece quando o nome já existe', () => {
    expect(offerCreate('supino reto', searchExercises('supino reto'))).toBeNull()
  })

  it('não oferece com a busca vazia', () => {
    expect(offerCreate('   ', [])).toBeNull()
  })
})

describe('findByRef', () => {
  it('acha o exercício da biblioteca pelo ref', () => {
    expect(findByRef('lib:supino-reto')?.name).toBe('Supino reto')
  })

  it('ref desconhecido devolve undefined', () => {
    expect(findByRef('lib:nao-existe')).toBeUndefined()
  })
})
