import { AREA, chart, route } from "./chart"

// The instruments painted over the picture: a map that turns with you, and a rev counter.

const { PI, cos, sin, min, max, round } = Math
const FACE = "'Clash Display', Inter, sans-serif", SMALL = "Inter, sans-serif"
const AMBER = "#ffb43a", RED = "#ff4b33", ICE = "#5fd0ff"
let map
export const cityMap = () => (map ??= chart(1))

const boxes = new WeakMap()
/** The size of a canvas on the page. Asking for it in every frame would make the browser lay out the page every time. */
function sizeOf(canvas) {
  if (!boxes.has(canvas)) {
    const read = () => boxes.set(canvas, [canvas.clientWidth, canvas.clientHeight])
    read()
    if (window.ResizeObserver) new ResizeObserver(read).observe(canvas)
  }
  return boxes.get(canvas)
}
/** Sizes a canvas to its box and hands back a brush measured in page pixels. */
function brush(canvas) {
  const dpr = min(2, window.devicePixelRatio || 1), [w, h] = sizeOf(canvas)
  if (!w || !h) return null
  if (canvas.width !== round(w * dpr) || canvas.height !== round(h * dpr)) (canvas.width = round(w * dpr)), (canvas.height = round(h * dpr))
  const g = canvas.getContext("2d")
  if (!g) return null
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  return { g, w, h }
}

/** One mark on a map: a colour, a white rim and, for the main stops, their first letter. */
export function mark(g, x, y, r, colour, letter, done) {
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  g.fillStyle = colour
  g.fill()
  g.lineWidth = max(1.2, r * 0.22)
  g.strokeStyle = done ? "#58f0a7" : "#fff"
  g.stroke()
  if (!letter) return
  g.fillStyle = "#fff"
  g.font = `700 ${r * 1.25}px ${SMALL}`
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(letter, x, y + r * 0.08)
}

export function arrow(g, x, y, r, turn) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.beginPath()
  for (const [a, b] of [[0, -1.15], [0.85, 0.95], [0, 0.5], [-0.85, 0.95]]) g.lineTo(a * r, b * r)
  g.closePath()
  g.fillStyle = "#fff"
  g.strokeStyle = "#0b0e12"
  g.lineWidth = r * 0.34
  g.lineJoin = "round"
  g.stroke()
  g.fill()
  g.restore()
}

export function way(g, points, width, colour = AMBER) {
  g.beginPath()
  points.forEach(([x, z]) => g.lineTo(x, z))
  g.lineJoin = g.lineCap = "round"
  g.strokeStyle = "#0b0e12"
  g.lineWidth = width * 1.7
  g.stroke()
  g.strokeStyle = colour
  g.lineWidth = width
  g.stroke()
}

export default class Dash {
  /** `places` are the stops, `stars` the things to collect. */
  constructor(radar, dial, { places, stars }) {
    Object.assign(this, { radar, dial, places, stars, tick: 0, zoom: 1, needle: 0 })
    document.fonts?.load(`600 40px ${FACE}`).catch(() => {})
  }

  paint(gauge, { found, goal, gates }) {
    this.tick++
    this.paintRadar(gauge, found, goal, gates)
    if (gauge.mode === "car" || gauge.mode === "boat") this.paintDial(gauge)
  }

  paintRadar(s, found, goal, gates) {
    const b = brush(this.radar)
    if (!b) return
    const { g, w, h } = b, cx = w / 2, cy = h * 0.6, aim = s.mode === "walk" ? 1.5 : 1.05 - min(1, s.speed / 260) * 0.45, k = (this.zoom += (aim - this.zoom) * 0.04) * (min(w, h) / 160)
    g.fillStyle = "#16303f"
    g.fillRect(0, 0, w, h)
    g.save()
    g.translate(cx, cy)
    g.scale(k, k)
    g.rotate(s.view)
    g.translate(-s.x, -s.z)
    g.drawImage(cityMap(), AREA.x, AREA.z, AREA.w, AREA.h)
    const target = gates ? null : goal
    if (target && s.mode !== "boat") {
      if (this.tick % 12 === 1 || this.goal !== target) this.path = route(s, target)
      this.path[0] = [s.x, s.z]
      way(g, this.path, 7)
    }
    if (gates) way(g, gates.path, 8, ICE)
    this.goal = target
    g.restore()

    // Marks stay upright, so they are placed by hand instead of turning with the map.
    const c = cos(s.view), n = sin(s.view), at = (p) => { const x = (p.x - s.x) * k, z = (p.z - s.z) * k; return [cx + x * c - z * n, cy + x * n + z * c] }
    const inside = ([x, y], pad) => x > -pad && x < w + pad && y > -pad && y < h + pad
    if (!gates) {
      this.stars.forEach((p, i) => { const q = at(p); if (!found.has(i) && inside(q, 4)) mark(g, ...q, 3, "#ffd23c") })
      for (const p of this.places) if (!p.big) { const q = at(p); if (inside(q, 4)) mark(g, ...q, 3, found.has(p.name) ? "#58f0a7" : p.color) }
      for (const p of this.places) if (p.big) { const q = at(p); if (inside(q, 8)) mark(g, ...q, 7, p.color, p.name[0], found.has(p.name)) }
    }
    // Where you are heading never leaves the map: it waits at the edge.
    const next = gates ? gates.next : target
    if (next) {
      const [x, y] = at(next), pad = 11, ex = min(w - pad, max(pad, x)), ey = min(h - pad, max(pad, y))
      mark(g, ex, ey, gates ? 6 : 8, gates ? ICE : next.color, gates ? "" : next.name[0], false)
    }
    for (const r of gates?.rivals || []) { const q = at(r); if (inside(q, 4)) mark(g, ...q, 4, RED) }
    arrow(g, cx, cy, 7.5, s.view - s.angle)

    // North.
    const a = -PI / 2 + s.view, reach = min((w / 2 - 11) / max(1e-3, Math.abs(cos(a))), (sin(a) < 0 ? cy - 11 : h - cy - 11) / max(1e-3, Math.abs(sin(a))))
    g.font = `700 11px ${SMALL}`
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.lineWidth = 3
    g.strokeStyle = "#0b0e12cc"
    const [nx, ny] = [cx + cos(a) * reach, cy + sin(a) * reach]
    g.strokeText("N", nx, ny)
    g.fillStyle = "#fff"
    g.fillText("N", nx, ny)
  }

  paintDial(s) {
    const b = brush(this.dial)
    if (!b) return
    const { g, w, h } = b, R = min(w, h) / 2 - 12, cx = w / 2, cy = h / 2 + 4, from = PI * 0.78, span = PI * 1.44, boat = s.mode === "boat", rpm = min(1, max(0, s.rpm))
    this.needle += (rpm - this.needle) * 0.5
    g.beginPath()
    g.arc(cx, cy, R + 8, 0, 7)
    const back = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R + 8)
    back.addColorStop(0, "rgba(9,11,15,.66)")
    back.addColorStop(0.82, "rgba(9,11,15,.5)")
    back.addColorStop(1, "rgba(9,11,15,0)")
    g.fillStyle = back
    g.fill()

    const bars = 48, red = 0.86, thick = R * 0.13
    g.lineWidth = thick
    for (let i = 0; i < bars; i++) {
      const t = i / bars, lit = t < this.needle, hot = t >= red
      g.beginPath()
      g.arc(cx, cy, R - thick / 2, from + span * t, from + span * (t + 0.62 / bars))
      g.strokeStyle = lit ? (hot ? RED : t > 0.6 ? AMBER : "#f5f2ea") : hot ? "rgba(255,75,51,.34)" : "rgba(255,255,255,.15)"
      g.stroke()
    }
    // Nitro runs along the outside.
    g.lineWidth = 3.5
    if (!boat) for (const [share, colour] of [[1, "rgba(95,208,255,.2)"], [s.nitro, s.boost > 0.2 ? "#d8f4ff" : ICE]]) {
      if (share < 0.01) continue
      g.beginPath()
      g.arc(cx, cy, R + 5, from, from + span * share)
      g.strokeStyle = colour
      g.stroke()
    }
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = `600 ${R * 0.12}px ${SMALL}`
    g.fillStyle = "rgba(245,242,234,.62)"
    if (!boat) for (let i = 0; i <= 8; i++) { const a = from + (span * i) / 8; g.fillText(i, cx + cos(a) * R * 0.71, cy + sin(a) * R * 0.71) }

    // Every digit gets the same room, so the number does not jitter.
    const digits = String(round(s.speed)), size = R * 0.5
    g.font = `600 ${size}px ${FACE}`
    const step = g.measureText("0").width * 1.02
    g.fillStyle = "#fff"
    ;[...digits].forEach((d, i) => g.fillText(d, cx + (i - (digits.length - 1) / 2) * step, cy - R * 0.02))
    g.font = `500 ${R * 0.13}px ${SMALL}`
    g.fillStyle = "rgba(245,242,234,.72)"
    g.fillText("km/h", cx, cy + R * 0.34)
    if (boat) return
    const gear = s.gear < 0 ? "R" : s.speed < 1 && !s.gas ? "N" : s.gear, gy = cy + R * 0.72
    g.fillStyle = this.needle > red ? RED : "#f5f2ea"
    g.font = `600 ${R * 0.32}px ${FACE}`
    g.fillText(gear, cx, gy)
  }
}
