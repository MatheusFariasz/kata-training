// Sons do Japão tradicional, sintetizados na hora (protótipo): madeira ao registrar, sino no fim do
// descanso, taiko e koto no recorde. Tocam conforme o grupo e o volume (Feature 2). Falha de áudio é ignorada.
import { isOn, type SoundGroup, type SoundKind, type SoundPrefs } from '../core/sound'

type Ctx = AudioContext

let ctx: Ctx | null = null
let master: GainNode | null = null

function ac(): Ctx {
  if (!ctx) {
    // "ambient" mistura com a música de outro app. No iPhone, a chave de silencioso cala (research R1).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient'
    ctx = new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  return ctx
}
const out = (_c: Ctx): AudioNode => master!

/** Fecha o áudio; o próximo som abre outro. */
export function resetAudio(): void {
  const old = ctx
  ctx = null
  master = null
  void old?.close().catch(() => undefined)
}

const RESUME_MS = 400

/**
 * Toca com o áudio rodando. Ao bloquear o iPhone ou atender uma ligação, ele fica "interrupted": é preciso
 * retomar, e às vezes ele não volta. Nesse caso abre um áudio novo (research R2).
 */
function whenRunning(play: () => void): void {
  const c = ac()
  if (c.state === 'running') return play()
  let settled = false
  const once = (fn: () => void) => () => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    try {
      fn()
    } catch {
      // sem áudio neste aparelho
    }
  }
  const renew = once(() => {
    resetAudio()
    void ac().resume().catch(() => undefined)
    play()
  })
  const timer = setTimeout(renew, RESUME_MS)
  c.resume().then(once(play), renew)
}

if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  })

function env(g: GainNode, t: number, a: number, v: number, d: number) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + a)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
}

function noise(c: Ctx, dur: number) {
  const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate)
  const x = b.getChannelData(0)
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1
  const n = c.createBufferSource()
  n.buffer = b
  return n
}

/** Hyoshigi: duas tábuas de madeira batendo. */
function wood(t: number, v: number) {
  const c = ac()
  const o = c.createOscillator()
  const g = c.createGain()
  const n = noise(c, 0.05)
  const f = c.createBiquadFilter()
  const g2 = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(1650, t)
  o.frequency.exponentialRampToValueAtTime(1350, t + 0.05)
  env(g, t, 0.002, 0.4 * v, 0.09)
  f.type = 'bandpass'
  f.frequency.value = 2600
  f.Q.value = 3
  env(g2, t, 0.001, 0.5 * v, 0.035)
  o.connect(g).connect(out(c))
  n.connect(f).connect(g2).connect(out(c))
  o.start(t)
  o.stop(t + 0.1)
  n.start(t)
}

/** Taiko: tambor grave. */
function taiko(t: number, v: number) {
  const c = ac()
  const o = c.createOscillator()
  const g = c.createGain()
  const n = noise(c, 0.2)
  const f = c.createBiquadFilter()
  const g2 = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(140, t)
  o.frequency.exponentialRampToValueAtTime(58, t + 0.35)
  env(g, t, 0.004, 0.9 * v, 0.55)
  f.type = 'lowpass'
  f.frequency.value = 900
  env(g2, t, 0.002, 0.35 * v, 0.16)
  o.connect(g).connect(out(c))
  n.connect(f).connect(g2).connect(out(c))
  o.start(t)
  o.stop(t + 0.6)
  n.start(t)
}

/** Koto: corda pinçada. */
function koto(t: number, hz: number, v: number) {
  const c = ac()
  const o = c.createOscillator()
  const o2 = c.createOscillator()
  const f = c.createBiquadFilter()
  const g = c.createGain()
  o.type = 'sawtooth'
  o2.type = 'triangle'
  o.frequency.value = hz
  o2.frequency.value = hz * 2.01
  f.type = 'lowpass'
  f.frequency.setValueAtTime(hz * 8, t)
  f.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.5)
  env(g, t, 0.003, 0.22 * v, 1.3)
  o.connect(f)
  o2.connect(f)
  f.connect(g).connect(out(c))
  for (const x of [o, o2]) {
    x.start(t)
    x.stop(t + 1.4)
  }
}

/** Rin: sino de templo. */
function bell(t: number, v: number) {
  const c = ac()
  for (const [hz, a, d] of [[880, 0.3, 2.6], [2380, 0.12, 1.6], [4320, 0.06, 0.9], [1310, 0.08, 2]]) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.value = hz
    env(g, t, 0.003, a * v, d)
    o.connect(g).connect(out(c))
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

function sound(kind: SoundKind, volume: number): void {
  if (typeof window === 'undefined' || !('AudioContext' in window || 'webkitAudioContext' in window)) return
  try {
    whenRunning(() => {
      const t = ac().currentTime + 0.01
      // O ouvido percebe volume em curva: 50% soa como metade com ganho 0,25.
      master!.gain.value = (volume / 100) ** 2
      if (kind === 'set') wood(t, 1)
      else if (kind === 'warm') wood(t, 0.5)
      else if (kind === 'rest' || kind === 'done') bell(t, 1)
      else if (kind === 'pr') {
        taiko(t, 1)
        taiko(t + 0.18, 0.7)
      } else {
        taiko(t, 1)
        taiko(t + 0.16, 0.7)
        ;[293.7, 311.1, 392, 440, 466.2, 587.3].forEach((hz, i) => koto(t + 0.3 + i * 0.11, hz, 0.9))
      }
    })
  } catch {
    // sem áudio neste aparelho
  }
}

/** Toca se o grupo do som estiver ligado. */
export function playSound(kind: SoundKind, prefs: SoundPrefs): void {
  if (isOn(kind, prefs)) sound(kind, prefs.volume)
}

const SAMPLE: Record<SoundGroup, SoundKind> = { set: 'set', rest: 'rest', record: 'rare' }

/** "Testar som": toca o som do grupo mesmo com ele desligado. */
export const testSound = (group: SoundGroup, volume: number): void => sound(SAMPLE[group], volume)

/** O navegador deixa vibrar? No iPhone, nunca. */
export const canVibrate = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

/** Vibração conforme o ajuste. */
export function vibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // sem vibração
  }
}
