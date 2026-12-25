/** Optional interface sounds and playable strings. The music player has separate controls. */
const KEY = "sound"
export const SOUND_EVENT = "site-sound"

/** A minor pentatonic for the HQ doors — every note sits inside E minor. */
const DOOR_NOTES = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63]

function readPref() {
  try {
    return (localStorage.getItem(KEY) ?? localStorage.getItem("roomSound")) === "1"
  } catch {
    return false
  }
}

let on = typeof window !== "undefined" ? readPref() : false
let ctx = null
let master = null
let guitarIn = null
let lastTick = 0
let lastHover = null
const strings = new Map()

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
    buildGuitarChain()
  }
  if (ctx.state === "suspended" && document.visibilityState === "visible") ctx.resume()
  return ctx
}

/** Body warmth + a soft room: dry and reverb, both into the master. */
function buildGuitarChain() {
  guitarIn = ctx.createGain()
  const body = ctx.createBiquadFilter()
  body.type = "peaking"
  body.frequency.value = 190
  body.Q.value = 1.1
  body.gain.value = 4
  const soft = ctx.createBiquadFilter()
  soft.type = "highshelf"
  soft.frequency.value = 2800
  soft.gain.value = -7
  guitarIn.connect(body).connect(soft)
  const dry = ctx.createGain()
  dry.gain.value = 0.8
  soft.connect(dry).connect(master)
  // Reverb: 2.6 s of decaying stereo noise as the impulse.
  const len = Math.round(ctx.sampleRate * 2.6)
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
  }
  const verb = ctx.createConvolver()
  verb.buffer = ir
  const wet = ctx.createGain()
  wet.gain.value = 0.38
  soft.connect(verb).connect(wet).connect(master)
}

/** Cache one Karplus-Strong pluck per pitch. */
function string(freq) {
  let buf = strings.get(freq)
  if (buf) return buf
  const rate = ctx.sampleRate
  const n = Math.round(rate / freq)
  buf = ctx.createBuffer(1, Math.round(rate * 2.8), rate)
  const out = buf.getChannelData(0)
  const ring = new Float32Array(n)
  for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < n; i++) ring[i] = 0.5 * (ring[i] + ring[i - 1])
  const decay = freq < 150 ? 0.9975 : 0.9955
  let idx = 0
  for (let i = 0; i < out.length; i++) {
    const cur = ring[idx]
    const next = ring[(idx + 1) % n]
    ring[idx] = decay * 0.5 * (cur + next)
    out[i] = cur
    idx = (idx + 1) % n
  }
  strings.set(freq, buf)
  return buf
}

/** A clean pluck (the HQ doors). */
function play(freq, when, velocity) {
  const src = ctx.createBufferSource()
  src.buffer = string(freq)
  const g = ctx.createGain()
  g.gain.value = velocity
  src.connect(g).connect(guitarIn)
  src.start(when)
}

/** A faint blip: "hover" high and short, "click" lower and rounder. */
function tick(kind) {
  if (!on || !ctx || ctx.state !== "running") return
  const now = performance.now()
  if (now - lastTick < 45) return
  lastTick = now
  const t = ctx.currentTime
  const click = kind === "click"
  const o = ctx.createOscillator()
  o.type = "sine"
  o.frequency.setValueAtTime(click ? 880 : 1760, t)
  o.frequency.exponentialRampToValueAtTime(click ? 440 : 1320, t + 0.04)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(click ? 0.04 : 0.012, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + (click ? 0.09 : 0.05))
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.1)
}

const INTERACTIVE = "a[href], button, [role='button'], summary, input[type='range']"

function onPointerOver(e) {
  if (e.pointerType && e.pointerType !== "mouse") return
  const el = e.target.closest?.(INTERACTIVE)
  if (el === lastHover) return
  lastHover = el
  if (el) tick("hover")
}
function onClick(e) {
  if (e.target.closest?.(INTERACTIVE)) tick("click")
}
function onVisibility() {
  if (!ctx) return
  if (document.visibilityState === "hidden") ctx.suspend()
  else if (on) ctx.resume()
}
/**
 * A remembered "on" can only start sounding after a gesture the browser
 * accepts for audio: a click, a key, or the end of a tap (pointerdown does
 * not count for touch). Stay attached until the context is really running.
 */
const GESTURES = ["click", "touchend", "keydown"]
function detachGestures() {
  GESTURES.forEach((g) => window.removeEventListener(g, onFirstGesture, true))
}
function onFirstGesture() {
  if (!on) return detachGestures()
  begin()
  if (ctx?.state === "running") return detachGestures()
  ctx?.resume().then(() => ctx.state === "running" && detachGestures(), () => {})
}

function begin() {
  audio()
  document.addEventListener("pointerover", onPointerOver, { passive: true })
  document.addEventListener("click", onClick, true)
}

function end() {
  document.removeEventListener("pointerover", onPointerOver)
  document.removeEventListener("click", onClick, true)
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", onVisibility)
  if (on) GESTURES.forEach((g) => window.addEventListener(g, onFirstGesture, true))
}

export function soundOn() {
  return on
}

/** Call from the toggle's click — the audio graph may only start on a gesture. */
export function setSound(next) {
  on = Boolean(next)
  try {
    localStorage.setItem(KEY, on ? "1" : "0")
  } catch {
    // storage unavailable — the choice lasts for this page only
  }
  if (on) begin()
  else end()
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: { on } }))
}

/** Pluck a string of the same guitar, at `freq` hertz. Silent while the sound is off. */
export function pluck(freq, gain = 0.25) {
  if (on && ctx?.state === "running") play(freq, ctx.currentTime, gain * 0.5)
}
/** Door note `index` (the HQ room). */
export function pluckNote(index, gain) {
  if (index >= 0) pluck(DOOR_NOTES[index % DOOR_NOTES.length], gain)
}
