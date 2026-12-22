import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SOUND } from '../core/sound'
import { canVibrate, playSound, resetAudio, testSound, vibrate } from './sound'

type State = AudioContextState | 'interrupted'
let made: FakeCtx[] = []
let bornAs: State = 'running'
let stuck = false

const param = () => ({ value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
class FakeCtx {
  state: State = bornAs
  currentTime = 0
  sampleRate = 100
  destination = {}
  gains: { gain: ReturnType<typeof param>; connect: (n: unknown) => unknown }[] = []
  started = 0
  constructor() {
    made.push(this)
  }
  resume = vi.fn(() => {
    if (stuck && made.length === 1) return new Promise<void>(() => undefined)
    this.state = 'running'
    return Promise.resolve()
  })
  close = vi.fn(async () => undefined)
  node = () => ({ connect: (n: unknown) => n, start: () => void this.started++, stop: () => undefined, frequency: param(), Q: param(), type: '', buffer: null })
  createOscillator = this.node
  createBufferSource = this.node
  createBiquadFilter = this.node
  createGain = () => {
    const g = { gain: param(), connect: (n: unknown) => n }
    this.gains.push(g)
    return g
  }
  createBuffer = () => ({ getChannelData: () => new Float32Array(5) })
}

beforeEach(() => {
  made = []
  bornAs = 'running'
  stuck = false
  vi.stubGlobal('AudioContext', FakeCtx)
})
afterEach(() => {
  resetAudio()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('playSound', () => {
  it('respeita o grupo e o volume (FR-007, FR-008)', () => {
    playSound('set', { ...DEFAULT_SOUND, set: false })
    playSound('rest', { ...DEFAULT_SOUND, volume: 0 })
    expect(made).toHaveLength(0)
    playSound('rest', { ...DEFAULT_SOUND, volume: 50 })
    expect(made[0].started).toBeGreaterThan(0)
    // o primeiro ganho criado é o mestre: 50% → 0,25
    expect(made[0].gains[0].gain.value).toBe(0.25)
  })

  it('volta a tocar depois de o iPhone interromper o áudio (FR-011)', async () => {
    playSound('set', DEFAULT_SOUND)
    const before = made[0].started
    made[0].state = 'interrupted'
    playSound('set', DEFAULT_SOUND)
    await Promise.resolve()
    expect(made[0].resume).toHaveBeenCalled()
    expect(made[0].started).toBeGreaterThan(before)
  })

  it('áudio que não retoma é trocado por um novo', async () => {
    vi.useFakeTimers()
    bornAs = 'suspended'
    stuck = true
    playSound('set', DEFAULT_SOUND)
    bornAs = 'running'
    await vi.advanceTimersByTimeAsync(500)
    expect(made).toHaveLength(2)
    expect(made[1].started).toBeGreaterThan(0)
  })

  it('não para a música de outro app: sessão de áudio "ambient" (FR-012)', () => {
    const audioSession = { type: 'auto' }
    vi.stubGlobal('navigator', { audioSession })
    playSound('set', DEFAULT_SOUND)
    expect(audioSession.type).toBe('ambient')
  })

  it('testar toca mesmo com o grupo desligado (FR-009)', () => {
    testSound('record', 40)
    expect(made[0].started).toBeGreaterThan(0)
  })
})

describe('vibração (FR-014)', () => {
  it('só onde o aparelho aceita, e só com o ajuste ligado', () => {
    vi.stubGlobal('navigator', {})
    expect(canVibrate()).toBe(false)
    const fn = vi.fn()
    vi.stubGlobal('navigator', { vibrate: fn })
    expect(canVibrate()).toBe(true)
    vibrate(10, false)
    expect(fn).not.toHaveBeenCalled()
    vibrate(10, true)
    expect(fn).toHaveBeenCalledWith(10)
  })
})
