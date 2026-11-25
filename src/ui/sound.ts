// Sons do Japão tradicional, sintetizados na hora (protótipo): madeira ao registrar, sino no fim do
// descanso, taiko e koto no recorde. Tocam só com o ajuste "Sons" ligado. Falha de áudio é ignorada.
type Ctx = AudioContext

let ctx: Ctx | null = null
function ac(): Ctx {
  ctx ??= new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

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
  o.connect(g).connect(c.destination)
  n.connect(f).connect(g2).connect(c.destination)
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
  o.connect(g).connect(c.destination)
  n.connect(f).connect(g2).connect(c.destination)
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
  f.connect(g).connect(c.destination)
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
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

export type SoundKind = 'set' | 'warm' | 'rest' | 'pr' | 'rare'

export function playSound(kind: SoundKind, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !('AudioContext' in window || 'webkitAudioContext' in window)) return
  try {
    const t = ac().currentTime + 0.01
    if (kind === 'set') wood(t, 1)
    else if (kind === 'warm') wood(t, 0.5)
    else if (kind === 'rest') bell(t, 1)
    else if (kind === 'pr') {
      taiko(t, 1)
      taiko(t + 0.18, 0.7)
    } else {
      taiko(t, 1)
      taiko(t + 0.16, 0.7)
      ;[293.7, 311.1, 392, 440, 466.2, 587.3].forEach((hz, i) => koto(t + 0.3 + i * 0.11, hz, 0.9))
    }
  } catch {
    // sem áudio neste aparelho
  }
}

/** Vibração conforme o ajuste. */
export function vibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // sem vibração
  }
}
