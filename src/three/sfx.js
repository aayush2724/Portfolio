// Tiny Web Audio sound kit for the 3D city: everything is synthesised, so no audio files ship.

/** One short note. `at` delays it, in seconds. */
export function tone(ctx, hz, { type = "sine", dur = 0.3, vol = 0.09, at = 0 } = {}) {
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = hz
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** A burst of filtered noise: footsteps, tyre screech, exhaust pops. `at` delays it. */
export function noise(ctx, { dur = 0.08, vol = 0.12, hz = 900, q = 1, at = 0 } = {}) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  src.buffer = buffer
  filter.type = "bandpass"
  filter.frequency.value = hz
  filter.Q.value = q
  gain.gain.value = vol
  src.connect(filter).connect(gain).connect(ctx.destination)
  src.start(ctx.currentTime + at)
}

export const horn = (ctx) => {
  tone(ctx, 392, { type: "square", dur: 0.36, vol: 0.05 })
  tone(ctx, 494, { type: "square", dur: 0.36, vol: 0.05 })
}

export const jingle = (ctx) => [523, 659, 784].forEach((hz, i) => tone(ctx, hz, { at: i * 0.09, dur: 0.25 }))

export const ding = (ctx) => {
  tone(ctx, 988, { dur: 0.4, vol: 0.06 })
  tone(ctx, 1319, { dur: 0.5, vol: 0.05, at: 0.12 })
}

// Top of each gear as a share of top speed: seven short F1-style gears.
const GEARS = [0, 0.12, 0.24, 0.37, 0.51, 0.66, 0.82, 1.0001]

/** Gear and engine revs (0 = idle, 1 = redline) for a speed share (0–1). */
export function engineRpm(share) {
  const s = Math.min(1, Math.max(0, Math.abs(share)))
  const g = GEARS.findIndex((_, i) => s < GEARS[i + 1])
  const within = (s - GEARS[g]) / (GEARS[g + 1] - GEARS[g])
  // First gear pulls from idle; each upshift drops the revs back a little, F1 style.
  return { gear: g + 1, rpm: g === 0 ? 0.06 + within * 0.84 : 0.58 + within * 0.37 }
}

// How much bite the engine has: 0 is a pure smooth wail, 1 is the old harsh buzz.
const EDGE = 0.25

/** The engine tone: overtones fall away fast enough to wail, slow enough to bite. */
function engineWave(ctx) {
  const n = 24
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  for (let k = 1; k < n; k++) imag[k] = (k === 2 ? 0.75 : 1) / k ** (1.7 - EDGE * 0.8)
  return ctx.createPeriodicWave(real, imag)
}

function overdrive(ctx, amount) {
  const shaper = ctx.createWaveShaper()
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(amount * ((i / 1023) * 2 - 1)) / Math.tanh(amount)
  shaper.curve = curve
  shaper.oversample = "2x"
  return shaper
}

/**
 * A racing engine in the style of an F1 car: a chorus of engine tones with a
 * body layer an octave down and a "scream" an octave up, roughened by light
 * overdrive (scaled by EDGE), kept deep and quiet under a low-pass so nothing
 * gets shrill. Seven quick gears keep the revs in a
 * narrow, musical band; lifting off at high revs gives a few low thumps.
 */
export function engine(ctx) {
  const t0 = ctx.currentTime
  const wave = engineWave(ctx)
  const mix = ctx.createGain()
  const layer = (ratio, level) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.setPeriodicWave(wave)
    gain.gain.value = level
    osc.connect(gain).connect(mix)
    return { osc, gain, ratio }
  }
  // Main voice (two slightly detuned for a smooth chorus), body below, scream above.
  const layers = [layer(1, 0.55), layer(1.004, 0.45), layer(0.5, 0.5), layer(2, 0.12)]
  const scream = layers[3]

  // A faint roughness at idle only.
  const lope = ctx.createOscillator()
  const lopeDepth = ctx.createGain()
  lope.frequency.value = 9
  lope.connect(lopeDepth)
  lopeDepth.connect(layers[0].osc.frequency)

  const drive = overdrive(ctx, 1 + EDGE * 1.4)
  const muffler = ctx.createBiquadFilter()
  const body = ctx.createBiquadFilter()
  const out = ctx.createGain()
  muffler.type = "lowpass"
  muffler.Q.value = 0.6
  body.type = "peaking"
  body.frequency.value = 120
  body.Q.value = 0.9
  body.gain.value = 4
  mix.gain.value = 0.5
  out.gain.value = 0
  mix.connect(drive).connect(muffler).connect(body).connect(out).connect(ctx.destination)

  for (const { osc } of layers) osc.start(t0)
  lope.start(t0)

  let wasOnGas = false
  let lastRpm = 0
  return {
    /** share: speed / top speed; throttle: is the gas held. */
    set(share, throttle = false) {
      const { rpm } = engineRpm(share)
      const t = ctx.currentTime
      const fire = 35 + rpm * 130 // engine note in Hz: about 43 at idle, 160 at the limiter
      const glide = rpm < lastRpm - 0.1 ? 0.025 : 0.07 // drop fast on an upshift
      for (const { osc, ratio } of layers) osc.frequency.setTargetAtTime(fire * ratio, t, glide)
      scream.gain.gain.setTargetAtTime(throttle ? 0.08 + rpm * (0.12 + EDGE * 0.1) : 0.05, t, 0.12)
      lopeDepth.gain.setTargetAtTime(Math.max(0, 0.3 - rpm) * 6, t, 0.2)
      muffler.frequency.setTargetAtTime(450 + rpm * (900 + EDGE * 600) + (throttle ? 250 : 0), t, 0.1)
      out.gain.setTargetAtTime(0.03 + rpm * 0.025 + (throttle ? 0.012 : 0), t, 0.12)
      // Lift off the gas at high revs: a couple of soft, low thumps.
      if (wasOnGas && !throttle && rpm > 0.6) {
        for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++)
          noise(ctx, { dur: 0.06, vol: 0.12, hz: 180 + Math.random() * 120, q: 1.2, at: 0.06 + Math.random() * 0.4 })
      }
      wasOnGas = throttle
      lastRpm = rpm
    },
    stop() {
      const t = ctx.currentTime
      out.gain.setTargetAtTime(0, t, 0.05)
      for (const node of [...layers.map((l) => l.osc), lope]) node.stop(t + 0.3)
    },
  }
}

/** A typed player name made safe to show: letters, digits, space, . _ - only, 16 at most. */
export const cleanName = (text) =>
  text
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .replace(/\s+/g, " ")
    .slice(0, 16)
