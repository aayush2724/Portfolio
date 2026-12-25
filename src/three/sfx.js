// Web Audio sound kit for the 3D city: everything is synthesised, so no audio files ship.

const masters = new WeakMap()
/** Everything meets here, so many sounds at once get squeezed together instead of crackling. */
export function output(ctx) {
  let bus = masters.get(ctx)
  if (!bus) {
    bus = ctx.createGain()
    const squeeze = ctx.createDynamicsCompressor()
    squeeze.threshold.value = -16
    squeeze.ratio.value = 5
    squeeze.attack.value = 0.004
    squeeze.release.value = 0.18
    bus.connect(squeeze).connect(ctx.destination)
    masters.set(ctx, bus)
  }
  return bus
}

/** One short note. `at` delays it, in seconds. */
export function tone(ctx, hz, { type = "sine", dur = 0.3, vol = 0.09, at = 0 } = {}) {
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = hz
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
  osc.connect(gain).connect(output(ctx))
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** A burst of filtered noise: footsteps, exhaust pops, broken glass. `at` delays it. */
export function noise(ctx, { dur = 0.08, vol = 0.12, hz = 900, q = 1, at = 0, type = "bandpass" } = {}) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  src.buffer = buffer
  filter.type = type
  filter.frequency.value = hz
  filter.Q.value = q
  gain.gain.value = vol
  src.connect(filter).connect(gain).connect(output(ctx))
  src.start(ctx.currentTime + at)
}

/** The starting lights, and the chime of a checkpoint. */
export const beep = (ctx, hz) => [1, 2].forEach((k) => tone(ctx, hz * k, { type: "triangle", dur: hz > 500 ? 0.7 : 0.22, vol: 0.12 / k }))
export const chime = (ctx) => [784, 1175].forEach((hz, i) => tone(ctx, hz, { at: i * 0.06, dur: 0.22, vol: 0.05 }))
/** Two reeds a third apart, like a real car. `vol` is lower for cars further away. */
export const horn = (ctx, vol = 1) => {
  for (const hz of [349, 440]) for (const [k, type] of [[1, "sawtooth"], [2, "square"]]) tone(ctx, hz * k, { type, dur: 0.42, vol: (0.055 * vol) / k })
}
export const jingle = (ctx) => [523, 659, 784].forEach((hz, i) => tone(ctx, hz, { at: i * 0.09, dur: 0.25 }))
export const ding = (ctx) => {
  tone(ctx, 988, { dur: 0.4, vol: 0.06 })
  tone(ctx, 1319, { dur: 0.5, vol: 0.05, at: 0.12 })
}
/** Metal, then glass and gravel. `force` is how fast the car hit, in metres a second. */
export const crash = (ctx, force = 4) => {
  const k = Math.min(1, force / 14)
  noise(ctx, { dur: 0.16 + k * 0.2, vol: 0.3 + k * 0.6, hz: 130 + Math.random() * 60, q: 0.8 })
  noise(ctx, { dur: 0.1 + k * 0.25, vol: 0.12 + k * 0.3, hz: 900 + Math.random() * 700, q: 2.2 })
  for (const hz of [287, 611, 947]) tone(ctx, hz * (0.9 + Math.random() * 0.2), { type: "triangle", dur: 0.12 + k * 0.2, vol: 0.05 * k })
  if (force > 7) for (let i = 0; i < 7; i++) noise(ctx, { dur: 0.05, vol: 0.12 * k, hz: 3200 + Math.random() * 4200, q: 9, at: 0.05 + Math.random() * 0.4 })
}
const RING = { hydrant: 520, meter: 760, lamp: 240, lampTwin: 220, globe: 330, signal: 260, bin: 180, cone: 120, barrier: 420 }
/** Something light that the car knocked over. */
export const knock = (ctx, what) => {
  const hz = RING[what] || 300
  noise(ctx, { dur: 0.12, vol: 0.4, hz: hz * 0.8, q: 1.4 })
  for (const k of [1, 1.51, 2.62]) tone(ctx, hz * k, { type: "triangle", dur: 0.5 / k, vol: 0.07 / k })
}
export const thud = (ctx, force = 4) => noise(ctx, { dur: 0.22, vol: Math.min(0.9, 0.2 + force * 0.06), hz: 95, q: 0.9 })
export const splash = (ctx) => {
  noise(ctx, { dur: 0.9, vol: 0.5, hz: 700, q: 0.5 })
  noise(ctx, { dur: 1.3, vol: 0.25, hz: 2600, q: 0.6, at: 0.08 })
}
export const step = (ctx, soft) => noise(ctx, { dur: soft ? 0.09 : 0.055, vol: 0.13, hz: soft ? 320 : 620 })

/** How each kind of car sounds: cylinders, revs at the limiter, how unevenly it fires, pipe length, and its turbo. */
const VOICES = {
  gt: { cylinders: 6, limit: 7600, uneven: 0.12, pipe: 1, turbo: 1 },
  wedge: { cylinders: 10, limit: 8800, uneven: 0.06, pipe: 1.18, turbo: 0 },
  muscle: { cylinders: 8, limit: 6600, uneven: 0.36, pipe: 0.8, turbo: 0.25 },
  rover: { cylinders: 6, limit: 5800, uneven: 0.2, pipe: 0.74, turbo: 0.7 },
  boat: { cylinders: 6, limit: 4600, uneven: 0.24, pipe: 0.66, turbo: 0 },
  "jet ski": { cylinders: 4, limit: 7200, uneven: 0.18, pipe: 1.3, turbo: 0 },
}
const BANDS = [0.16, 0.36, 0.62, 1]
const PIPES = [[78, 0.02, 1], [156, 0.014, 0.8], [310, 0.009, 0.55], [640, 0.005, 0.34], [1350, 0.0028, 0.2], [2700, 0.0015, 0.1]]

/**
 * A seamless loop of an engine at one speed. Every spark sends a pulse down the exhaust, which rings like an
 * organ pipe; tails that run past the end of the loop carry on at its start.
 */
export function engineLoop(rate, { cylinders, limit, uneven, pipe }, share, load, random = Math.random) {
  const cycle = 120 / (limit * share), cycles = Math.max(4, Math.round(0.8 / cycle)), n = Math.round(cycle * cycles * rate), out = new Float32Array(n)
  // The same cylinders are always a little weaker: that is what makes a V8 burble.
  const own = Array.from({ length: cylinders }, (_, i) => 1 - uneven * (0.5 + 0.5 * Math.sin(i * 2.4 + 1)))
  const pulse = new Float32Array(Math.round(rate * 0.06))
  for (const [hz, decay, level] of PIPES) {
    const w = (hz * pipe * 2 * Math.PI) / rate, fall = Math.exp(-1 / (decay * rate))
    let a = level * (hz > 400 ? 0.35 + 0.9 * load : 1)
    for (let i = 0; i < pulse.length && a > 1e-4; i++, a *= fall) pulse[i] += a * Math.sin(w * i)
  }
  for (let k = 0; k < cycles * cylinders; k++) {
    const power = own[k % cylinders] * (0.9 + 0.2 * random()), at = (Math.floor(((k + (random() - 0.5) * 0.05) / (cycles * cylinders)) * n) + n) % n
    // The hiss of gas leaving is stronger with an open throttle.
    let gas = power * (0.05 + 0.2 * load)
    for (let i = 0, j = at; i < pulse.length; i++, gas *= 0.975) {
      out[j] += power * pulse[i] + (gas > 1e-4 ? gas * (random() * 2 - 1) : 0)
      if (++j === n) j = 0
    }
  }
  let peak = 0, middle = 0
  for (const v of out) middle += v / n
  for (let i = 0; i < n; i++) (out[i] = Math.tanh((out[i] - middle) * (0.8 + load * 0.7))), (peak = Math.max(peak, Math.abs(out[i])))
  for (let i = 0; i < n; i++) out[i] /= peak || 1
  return out
}

const loops = new WeakMap()
function voiceBuffers(ctx, kind) {
  if (!loops.has(ctx)) loops.set(ctx, {})
  return (loops.get(ctx)[kind] ??= BANDS.flatMap((share) =>
    [1, 0].map((load) => {
      const data = engineLoop(ctx.sampleRate, VOICES[kind], share, load), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
      buffer.getChannelData(0).set(data)
      return { buffer, share, load }
    }),
  ))
}

/** An endless hiss to filter into wind, rain, tyres and the sea. */
function hiss(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  return src
}

/**
 * An engine that follows the revs: loops recorded at four speeds, with and without load, are bent to the right
 * pitch and faded into each other. `set({ rpm, gas, boost })`: rpm runs from 0 to 1, the limiter.
 */
export function engine(ctx, kind = "gt") {
  const voice = VOICES[kind] ? kind : "gt", { turbo } = VOICES[voice], t0 = ctx.currentTime
  const mix = ctx.createGain(), muffler = ctx.createBiquadFilter(), out = ctx.createGain()
  muffler.type = "lowpass"
  muffler.frequency.value = 900
  out.gain.value = 0
  mix.connect(muffler).connect(out).connect(output(ctx))
  const parts = voiceBuffers(ctx, voice).map(({ buffer, share, load }) => {
    const src = ctx.createBufferSource(), gain = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    gain.gain.value = 0
    src.connect(gain).connect(mix)
    src.start(t0, Math.random() * buffer.duration)
    return { src, gain, share, load }
  })
  const air = hiss(ctx), whistle = ctx.createBiquadFilter(), blow = ctx.createGain()
  whistle.type = "bandpass"
  whistle.Q.value = 14
  blow.gain.value = 0
  air.connect(whistle).connect(blow).connect(output(ctx))
  air.start(t0)

  let spool = 0, open = 0, last = 0, wasOn = false, ended = false
  return {
    /** `vol` is lower for an engine further away. */
    set({ rpm = 0.1, gas = 0, boost = 0, vol = 1 }) {
      if (ended) return
      const t = ctx.currentTime, dt = Math.min(0.1, t - last), revs = Math.max(0.12, Math.min(1.04, rpm)), on = gas > 0
      last = t
      open += ((on ? 1 : 0) - open) * Math.min(1, dt * 12)
      for (const { src, gain, share, load } of parts) {
        const k = BANDS.indexOf(share), lo = BANDS[k - 1] ?? 0, hi = BANDS[k + 1] ?? 2
        const near = revs < share ? (revs - lo) / (share - lo) : (hi - revs) / (hi - share)
        src.playbackRate.setTargetAtTime(revs / share, t, 0.02)
        gain.gain.setTargetAtTime(Math.sqrt(Math.max(0, k === 0 && revs < share ? 1 : near)) * Math.sqrt(load ? open : 1 - open), t, 0.03)
      }
      muffler.frequency.setTargetAtTime(700 + revs * 2600 + open * 2200 + boost * 2600, t, 0.05)
      out.gain.setTargetAtTime((0.09 + revs * 0.09 + open * 0.07 + boost * 0.05) * vol, t, 0.05)
      spool += ((on ? revs : 0) - spool) * Math.min(1, dt * (on ? 1.8 : 7))
      whistle.frequency.setTargetAtTime(2400 + spool * 6200, t, 0.05)
      blow.gain.setTargetAtTime(turbo * spool * spool * 0.05 * vol, t, 0.05)
      if (wasOn && !on && rpm > 0.55 && vol > 0.5) {
        if (turbo && spool > 0.5) noise(ctx, { dur: 0.28, vol: 0.09 * turbo, hz: 3800, q: 1.4 })
        for (let i = 0; i < 2 + Math.random() * 3; i++) noise(ctx, { dur: 0.05, vol: 0.2, hz: 160 + Math.random() * 190, q: 1.3, at: 0.08 + Math.random() * 0.5 })
      }
      wasOn = on
    },
    stop() {
      ended = true
      const t = ctx.currentTime
      for (const g of [out, blow]) g.gain.setTargetAtTime(0, t, 0.05)
      for (const src of [air, ...parts.map((p) => p.src)]) src.stop(t + 0.3)
    },
  }
}

/** The world around the car: wind, tyres, rain, nitrous and the sea, all cut from one hiss. */
export function surroundings(ctx) {
  const src = hiss(ctx), out = ctx.createGain(), layers = {}
  out.connect(output(ctx))
  const layer = (name, type, hz, q = 0.7) => {
    const filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(out)
    layers[name] = { filter, gain }
  }
  layer("wind", "lowpass", 500)
  layer("road", "lowpass", 150)
  layer("skid", "bandpass", 980, 7)
  layer("squeal", "bandpass", 1620, 16)
  layer("dirt", "bandpass", 420, 0.8)
  layer("rain", "highpass", 2600)
  layer("nitro", "bandpass", 1500, 0.6)
  layer("sea", "lowpass", 620)
  src.start()
  let ended = false
  const to = (name, level, hz) => {
    layers[name].gain.gain.setTargetAtTime(level, ctx.currentTime, 0.06)
    if (hz) layers[name].filter.frequency.setTargetAtTime(hz, ctx.currentTime, 0.05)
  }
  return {
    /** Everything from 0 to 1. `soft` is sand or grass, `sea` how close the water is. */
    set({ wind = 0, slip = 0, soft = false, wet = 0, rain = 0, boost = 0, sea = 0, roll = 0 }) {
      if (ended) return
      const t = ctx.currentTime, wobble = Math.sin(t * 23) * 40 + Math.sin(t * 7.3) * 60, bite = soft ? 0 : Math.min(1, slip * 1.6)
      to("wind", wind * wind * 0.34, 260 + wind * 1100)
      to("road", roll * 0.5, 90 + roll * 120)
      to("skid", bite * (1 - wet * 0.6) * 0.5, 860 + slip * 320 + wobble)
      to("squeal", bite * (1 - wet * 0.85) * 0.55, 1420 + slip * 520 + wobble * 1.6)
      to("dirt", soft ? Math.min(0.4, roll * 0.5 + slip * 0.2) : wet * roll * 0.16, soft ? 420 : 1900)
      to("rain", rain * 0.05)
      to("nitro", boost * 0.24, 1100 + boost * 1500)
      to("sea", sea * (0.07 + 0.05 * Math.sin(t * 0.55) + 0.03 * Math.sin(t * 0.21 + 1)))
    },
    stop() {
      ended = true
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.06)
      src.stop(ctx.currentTime + 0.4)
    },
  }
}

/** A typed player name made safe to show: letters, digits, space, . _ - only, 16 at most. */
export const cleanName = (text) =>
  text
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .replace(/\s+/g, " ")
    .slice(0, 16)
