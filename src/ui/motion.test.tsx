/// <reference types="node" />
// FR-054 e movimento reduzido: toda animação termina antes de 3 s e, com movimento reduzido, nada se mexe.
import { act, render } from '@testing-library/react'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CraneHost, flyCrane } from './Crane'
import { dropLeaves, driftLeaves, LeavesHost, LIFE_MS } from './Leaves'
import { showSunrise, SunriseHost } from './Sunrise'
import { showWave, WaveCoverHost } from './WaveCover'

const MAX_S = 3

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f: string) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? cssFiles(p) : p.endsWith('.css') ? [p] : []
  })
}
const css = cssFiles(join(process.cwd(), 'src')).map((p) => [p, readFileSync(p, 'utf8')] as const)

const seconds = (v: string) => (v.endsWith('ms') ? parseFloat(v) / 1000 : parseFloat(v))

describe('CSS', () => {
  it('animações que terminam duram menos de 3 s (as em loop são ondas contínuas)', () => {
    expect(css.length).toBeGreaterThan(5)
    const long: string[] = []
    for (const [file, text] of css)
      for (const m of text.matchAll(/animation:\s*([^;]+);/g)) {
        const decl = m[1]
        if (/infinite/.test(decl)) continue
        for (const t of decl.match(/(?<![\w-])\d*\.?\d+m?s\b/g) ?? []) if (seconds(t) >= MAX_S) long.push(`${file}: ${decl}`)
      }
    expect(long).toEqual([])
  })

  it('movimento reduzido para animações (inclusive as em loop) e transições em todo o app', () => {
    const tokens = css.find(([p]) => p.endsWith('tokens.css'))![1]
    const block = /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{([^}]+)\}/.exec(tokens)?.[1] ?? ''
    expect(block).toMatch(/animation-duration:\s*0\.01ms !important/)
    expect(block).toMatch(/animation-iteration-count:\s*1 !important/)
    expect(block).toMatch(/transition-duration:\s*0\.01ms !important/)
  })

  it('com movimento reduzido, folhas e grou somem (viram nada em vez de movimento)', () => {
    const base = css.find(([p]) => p.endsWith('base.css'))![1]
    const reduced = [...base.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?\})\s*\}/g)].map((m) => m[1]).join('\n')
    expect(reduced).toMatch(/\.leaf\s*\{\s*display:\s*none/)
    expect(reduced).toMatch(/\.crane\s*\{\s*display:\s*none/)
  })
})

describe('efeitos', () => {
  afterEach(() => vi.useRealTimers())

  it('folhas: atraso + duração de cada uma abaixo de 3 s e somem da tela em 3 s', () => {
    vi.useFakeTimers()
    const { container } = render(<LeavesHost />)
    act(() => {
      dropLeaves()
      driftLeaves()
    })
    const leaves = [...container.querySelectorAll<HTMLElement>('.leaf')]
    expect(leaves).toHaveLength(9)
    for (const l of leaves) expect(seconds(l.style.animationDelay) + seconds(l.style.getPropertyValue('--d'))).toBeLessThan(MAX_S)
    expect(LIFE_MS).toBeLessThanOrEqual(MAX_S * 1000)
    act(() => vi.advanceTimersByTime(LIFE_MS))
    expect(container.querySelectorAll('.leaf')).toHaveLength(0)
  })

  it('grou, sol e onda saem da tela antes de 3 s', () => {
    vi.useFakeTimers()
    const { container } = render(
      <>
        <CraneHost />
        <SunriseHost />
        <WaveCoverHost />
      </>,
    )
    act(() => {
      flyCrane()
      showSunrise(true)
      showWave()
    })
    expect(container.childElementCount).toBeGreaterThanOrEqual(3)
    act(() => vi.advanceTimersByTime(MAX_S * 1000 - 1))
    expect(container).toBeEmptyDOMElement()
  })
})
