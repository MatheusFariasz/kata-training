import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SOUND } from '../../core/sound'
import * as sound from '../../ui/sound'
import { SoundSheet, soundSummary } from './SoundSheet'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const setup = (prefs = DEFAULT_SOUND) => {
  const onChange = vi.fn()
  render(<SoundSheet prefs={prefs} onChange={onChange} onClose={() => undefined} />)
  return onChange
}

describe('Sons', () => {
  it('três grupos com chave e teste; volume de 10 em 10', async () => {
    const play = vi.spyOn(sound, 'testSound').mockImplementation(() => undefined)
    const onChange = setup({ ...DEFAULT_SOUND, set: false, volume: 50 })
    expect(screen.getAllByRole('switch').map((s) => [s.getAttribute('aria-label'), s.getAttribute('aria-checked')])).toEqual([
      ['Ao registrar série', 'false'],
      ['Fim do descanso', 'true'],
      ['Recordes e conclusão', 'true'],
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Testar som: Ao registrar série' }))
    expect(play).toHaveBeenCalledWith('set', 50)
    await userEvent.click(screen.getByRole('switch', { name: 'Fim do descanso' }))
    expect(onChange).toHaveBeenCalledWith({ soundRest: false })
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir Volume' }))
    expect(onChange).toHaveBeenCalledWith({ volume: 40 })
  })

  it('volume zero: avisa em vez de tocar nada', () => {
    setup({ ...DEFAULT_SOUND, volume: 0 })
    expect(screen.getByRole('button', { name: 'Diminuir Volume' })).toBeDisabled()
    expect(screen.getByText('O volume está em zero: nenhum som toca.')).toBeInTheDocument()
  })

  it('no iPhone, avisa sobre a chave de silencioso', () => {
    vi.stubGlobal('navigator', { userAgent: 'iPhone', maxTouchPoints: 5 })
    setup()
    expect(screen.getByText(/chave de silencioso/)).toBeInTheDocument()
  })

  it('resumo na lista de Pessoal', () => {
    expect(soundSummary(DEFAULT_SOUND)).toBe('100%')
    expect(soundSummary({ ...DEFAULT_SOUND, set: false, volume: 40 })).toBe('2 de 3 · 40%')
    expect(soundSummary({ ...DEFAULT_SOUND, volume: 0 })).toBe('desligados')
    expect(soundSummary({ set: false, rest: false, record: false, volume: 50 })).toBe('desligados')
  })
})
