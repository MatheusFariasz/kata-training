// Contraste (Feature 2, FR-016 e FR-017) e tamanho mínimo do texto (FR-018, FR-019), lidos do CSS de verdade.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/ui/tokens.css', 'utf8')
const vars = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2]]))
const light = vars(css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme')))
const darkBlock = css.slice(css.indexOf(":root[data-theme='dark'] {"))
const dark = { ...light, ...vars(darkBlock.slice(0, darkBlock.indexOf('}'))) }
const systemBlock = css.slice(css.indexOf('@media (prefers-color-scheme'), css.indexOf(":root[data-theme='dark'] {"))

type Rgb = [number, number, number]
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb
const mix = (a: string, pct: number, b: string) => rgb(a).map((v, i) => v * pct + rgb(b)[i] * (1 - pct)) as Rgb
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string | Rgb, b: string | Rgb) => {
  const [x, y] = [a, b].map((c) => lum(typeof c === 'string' ? rgb(c) : c)).sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe.each([['claro', light], ['escuro', dark]])('tema %s', (_n, t) => {
  const surfaces = ['bg', 'sf', 'sf2'] as const
  it.each(['fg', 'mu', 'ac', 'prt', 'okt', 'gdt'].flatMap((c) => surfaces.map((s) => [c, s])))('texto --%s sobre --%s passa de 4,5', (c, s) => {
    expect(ratio(t[c], t[s])).toBeGreaterThanOrEqual(4.5)
  })
  it.each(surfaces.map((s) => [s]))('contorno de controle --bd sobre --%s passa de 3', (s) => {
    expect(ratio(t.bd, t[s])).toBeGreaterThanOrEqual(3)
  })
  it.each([['oa', 'ac'], ['po', 'pr'], ['oko', 'ok'], ['gdo', 'gd'], ['gdo', 'flat'], ['bg', 'fg']])('texto --%s sobre botão --%s passa de 4,5', (c, s) => {
    expect(ratio(t[c], t[s])).toBeGreaterThanOrEqual(4.5)
  })
  it('selos de todas as cores e as etiquetas subindo e caindo', () => {
    for (const k of ['anil', 'vermelhao', 'pinheiro', 'ocre', 'ameixa', 'sumi']) expect(ratio('#ffffff', t[`t-${k}`]), k).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t.okt, mix(t.ok, 0.12, t.sf))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t.prt, mix(t.pr, 0.12, t.sf))).toBeGreaterThanOrEqual(4.5)
  })
})

it('o tema escuro do sistema é igual ao escolhido', () => {
  expect({ ...light, ...vars(systemBlock) }).toEqual(dark)
})

describe('tamanho do texto', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith('.css') || f.endsWith('.tsx') ? [join(dir, f)] : []))
  it('todo texto cresce com o ajuste e tem 12 px ou mais no Padrão', () => {
    const bad: string[] = []
    for (const f of files('src').filter((x) => !x.includes('.test.')))
      for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries()) {
        const m = /\bfont(?:-size)?:\s*([^;]*\dpx[^;]*)/.exec(line) ?? /fontSize:\s*([^}]+)/.exec(line)
        if (!m) continue
        if (!/var\(--tsb?\)/.test(m[1])) bad.push(`${f}:${i + 1} não cresce`)
        if ([...m[1].matchAll(/([\d.]+)px/g)].some((x) => Number(x[1]) < 12)) bad.push(`${f}:${i + 1} menor que 12 px`)
      }
    expect(bad).toEqual([])
  })
})
