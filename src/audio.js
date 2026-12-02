// Tiny Web Audio engine: every collision becomes a soft, plucky note.

export const SCALES = {
  'Пентатоника': [0, 2, 4, 7, 9],
  'Минор (пентатоника)': [0, 3, 5, 7, 10],
  'Дорийский': [0, 2, 3, 5, 7, 9, 10],
  'Целотонная': [0, 2, 4, 6, 8, 10],
  'Хиджаз': [0, 1, 4, 5, 7, 8, 10],
}

const ROOT_HZ = 196 // G3
const OCTAVES = 3

export function buildNotes(scaleName) {
  const steps = SCALES[scaleName] ?? SCALES['Пентатоника']
  const notes = []
  for (let o = 0; o < OCTAVES; o++) {
    for (const s of steps) notes.push(ROOT_HZ * Math.pow(2, (o * 12 + s) / 12))
  }
  notes.push(ROOT_HZ * Math.pow(2, OCTAVES))
  return notes
}

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.volume = 0.6
    this.active = 0
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    this.ctx = ctx

    this.master = ctx.createGain()
    this.master.gain.value = this.volume

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 6

    // simple feedback delay = cheap "space"
    const delay = ctx.createDelay(1)
    delay.delayTime.value = 0.28
    const fb = ctx.createGain()
    fb.gain.value = 0.35
    const wet = ctx.createGain()
    wet.gain.value = 0.28
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2200

    this.bus = ctx.createGain()
    this.bus.connect(this.master)
    this.bus.connect(delay)
    delay.connect(lp)
    lp.connect(fb)
    fb.connect(delay)
    lp.connect(wet)
    wet.connect(this.master)
    this.master.connect(comp)
    comp.connect(ctx.destination)
  }

  setVolume(v) {
    this.volume = v
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02)
  }

  play(freq, velocity = 0.5) {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running' || this.active > 24) return
    const t = ctx.currentTime
    const vel = Math.min(1, Math.max(0.08, velocity))

    const osc = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc2.type = 'sine'
    osc.frequency.value = freq
    osc2.frequency.value = freq * 2
    const g2 = ctx.createGain()
    g2.gain.value = 0.25

    const peak = 0.5 * vel
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)

    osc.connect(g)
    osc2.connect(g2)
    g2.connect(g)
    g.connect(this.bus)
    osc.start(t)
    osc2.start(t)
    osc.stop(t + 1)
    osc2.stop(t + 1)

    this.active++
    osc.onended = () => {
      this.active--
      g.disconnect()
    }
  }
}
