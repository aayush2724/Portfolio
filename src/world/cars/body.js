import { box, clamp, curve, mesh, mix, smax, smin, smooth } from "../gfx/solid"

// A car is described the way a designer draws it: a side view, a plan view, a section and the two ends.
// x is sideways (0 in the middle), y is up, z runs forwards with 0 half way between the axles. Metres.

const bump = (t) => ((t = 1 - t * t), t <= 0 ? 0 : t * t * t)

/** Distance to a flat outline of [x, y] corners, negative inside, with corners rounded by `r`. */
export const outline = (points, r = 0.012) => (x, y) => {
  let d = 1e9, inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), dx = wx - ex * t, dy = wy - ey * t
    d = Math.min(d, dx * dx + dy * dy)
    if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside
  }
  return (inside ? -Math.sqrt(d) : Math.sqrt(d)) + r * 0.4
}

export const GT = {
  name: "gt",
  axle: [1.37, -1.33],
  radius: 0.345,
  arch: 0.05,
  track: [0.83, 0.825],
  tyre: [0.265, 0.315],
  bounds: [2.4, 1.36],
  top: [[-2.4, 1.02], [-2.15, 1.015], [-1.8, 0.985], [-1.3, 0.965], [-0.6, 0.95], [0.3, 0.935], [0.85, 0.895], [1.3, 0.83], [1.7, 0.76], [2.05, 0.67], [2.4, 0.55]],
  crown: 0.035,
  ridge: [0.085, 0.055],
  dome: 0.022,
  plan: [[-2.4, 0.88], [-1.9, 0.95], [-1.33, 0.982], [-0.75, 0.94], [0, 0.9], [0.7, 0.915], [1.37, 0.965], [1.95, 0.94], [2.4, 0.86]],
  section: [[0.05, 0.15], [0.18, 0.095], [0.32, 0.04], [0.46, 0.012], [0.6, 0], [0.72, 0.002], [0.82, 0.022], [0.92, 0.075], [1.1, 0.22]],
  crease: [[-2.3, 0.86], [-1.3, 0.8], [0, 0.735], [1.3, 0.7], [2.3, 0.64]],
  nose: [[0.05, 2.1], [0.14, 2.18], [0.26, 2.225], [0.4, 2.25], [0.5, 2.26], [0.58, 2.245], [0.66, 2.19], [0.78, 2.05], [0.95, 1.85]],
  tail: [[0.05, 1.9], [0.2, 2.02], [0.36, 2.15], [0.5, 2.2], [0.7, 2.21], [0.84, 2.225], [0.95, 2.27], [1.1, 2.3]],
  sweep: [0.4, 2.3, 0.24, 3],
  roof: [[-2.4, 0.8], [-2.0, 0.93], [-1.6, 1.05], [-1.1, 1.17], [-0.6, 1.252], [-0.15, 1.278], [0.16, 1.24], [0.5, 1.1], [0.95, 0.88], [1.4, 0.65]],
  glass: [[-2.4, 0.4], [-1.8, 0.52], [-1.3, 0.645], [-0.7, 0.735], [0, 0.765], [0.5, 0.75], [1.0, 0.69], [1.4, 0.6]],
  tumble: 0.42,
  scallop: 0.036,
  // Openings and recesses: the face they are cut from, their shape on it and how deep they go.
  cuts: [
    { face: "front", at: [[-0.1, 0.5], [0.4, 0.5], [0.5, 0.44], [0.42, 0.185], [-0.1, 0.185]], deep: 0.1 },
    { face: "front", at: [[0.6, 0.43], [0.8, 0.47], [0.875, 0.44], [0.83, 0.22], [0.62, 0.2]], deep: 0.09 },
    { face: "rear", at: [[-0.1, 0.84], [0.7, 0.84], [0.92, 0.79], [0.92, 0.735], [0.72, 0.762], [-0.1, 0.77]], deep: 0.035 },
    { face: "rear", at: [[-0.1, 0.62], [0.27, 0.62], [0.24, 0.475], [-0.1, 0.475]], deep: 0.028 },
    { face: "rear", at: [[-0.1, 0.37], [0.6, 0.37], [0.74, 0.27], [0.7, 0], [-0.1, 0]], deep: 0.16 },
    { face: "rear", at: [[0.8, 0.58], [0.93, 0.6], [0.93, 0.33], [0.85, 0.36]], deep: 0.05 },
    { face: "side", at: [[0.9, 0.735], [0.77, 0.7], [0.75, 0.5], [0.83, 0.53]], deep: 0.035 },
  ],
  lamp: [[0.5, 0.64], [0.62, 0.668], [0.8, 0.712], [0.9, 0.715], [0.885, 0.672], [0.78, 0.636], [0.6, 0.598], [0.5, 0.6]],
}

/** Builds the distance function of a painted body from its drawings. */
export function shell(s) {
  const top = curve(s.top, 0.07), plan = curve(s.plan, 0.1), section = curve(s.section, 0.03), nose = curve(s.nose, 0.03), tail = curve(s.tail, 0.025)
  const roof = curve(s.roof, 0.06), glass = curve(s.glass, 0.08), crease = curve(s.crease, 0.1)
  const [frontSweep, frontPow, rearSweep, rearPow] = s.sweep, [zf, zr] = s.axle, cut = s.radius + s.arch
  const cuts = { front: [], rear: [], side: [] }
  for (const c of s.cuts) cuts[c.face].push({ shape: outline(c.at), deep: c.deep, reach: Math.max(...c.at.map((p) => p[1])) })
  const carve = (d, list, u, v, depth) => {
    for (const { shape, deep, reach } of list) {
      if (v > reach + 0.1 || depth < -deep - 0.12) continue
      const hole = Math.max(shape(u, v), -depth - deep)
      if (hole < 0.05) d = smax(d, -hole, 0.014)
    }
    return d
  }
  const lower = (x, y, z) => {
    const df = Math.hypot(z - zf, y - s.radius), dr = Math.hypot(z - zr, y - s.radius)
    // Arches swell outwards, and the doors between them are scooped.
    const flare = 0.032 * Math.exp(-(((df - cut) / 0.085) ** 2)) + 0.04 * Math.exp(-(((dr - cut) / 0.1) ** 2))
    const scoop = s.scallop * bump(z / 0.92) * bump((y - 0.4 - 0.05 * z) / 0.2)
    // One crease runs the length of the car: the panel leans in above it.
    const above = y - crease(z), fold = 0.055 * Math.max(0, above + Math.sqrt(above * above + 0.0002)) * 0.5
    const side = (x - (plan(z) - section(y) + flare - scoop - fold)) * 0.96
    const across = x / 0.95
    const ridge = s.ridge[0] * bump((z - zf + 0.05) / 0.85) * bump((x - 0.74) / 0.34) + s.ridge[1] * bump((z - zr) / 0.8) * bump((x - 0.78) / 0.32)
    const dome = s.dome * smooth(0.06, 0, x - mix(0.34, 0.5, clamp((z < 0.8 ? 1 : (2.1 - z) / 1.3)))) * smooth(0.5, 0.95, z) * smooth(2.25, 1.9, z)
    const lid = (y - (top(z) - s.crown * across * across + ridge + dome)) * 0.97
    const front = (z - (nose(y) - frontSweep * Math.pow(across, frontPow))) * 0.88
    const rear = (-z - (tail(y) - rearSweep * Math.pow(across, rearPow))) * 0.92
    let d = smax(side, lid, z > 1.6 || z < -1.6 ? 0.08 : 0.065)
    d = smax(d, front, 0.075)
    d = smax(d, rear, 0.05)
    d = smax(d, 0.125 + clamp((-z - 1.72) * 0.34, 0, 0.3) - y, 0.02)
    if (z > 1.5) d = carve(d, cuts.front, x, y, front)
    else if (z < -1.5) d = carve(d, cuts.rear, x, y, rear)
    else if (cuts.side.length) d = carve(d, cuts.side, z, y, side)
    return d
  }
  const cabin = (x, y, z) => {
    const w = x / 0.62, bend = z > -0.15 ? 0.17 * w * w : -0.1 * w * w
    const over = (y - (roof(z + bend * smooth(0, 0.5, Math.abs(z + 0.15))) - 0.045 * w * w)) * (z > 0.1 ? mix(0.98, 0.9, smooth(0.1, 0.4, z)) : 0.97)
    const up = y - 0.93, side = (x - (glass(z) - s.tumble * up - 0.35 * up * Math.abs(up))) * 0.92
    return smax(smax(over, side, 0.07), -z - 2.0, 0.1)
  }
  return (x, y, z) => {
    let d = lower(x, y, z)
    if (y > 0.8) d = smin(d, cabin(x, y, z), mix(0.022, 0.14, smooth(-0.5, -1.3, z)))
    const well = Math.min(Math.hypot(z - zf, y - s.radius), Math.hypot(z - zr, y - s.radius)) - cut
    return smax(d, -Math.max(well, 0.54 - x), 0.006)
  }
}

/** A door mirror: a teardrop on a thin arm. */
const mirror = (x, y, z) => {
  const u = x - 0.985, v = y - 0.985, w = z - 0.5
  const pod = smax(Math.hypot(u / 1.12, v / 0.72, w / (w > 0 ? 1.15 : 1)) * 0.8 - 0.075, -0.035 - w, 0.012)
  return smin(pod, box(x - 0.86, y - 0.945 - 0.14 * (x - 0.86), z - 0.52, 0.09, 0.009, 0.03, 0.008), 0.02)
}

export function buildBody(spec, cell = 0.03) {
  const [z, y] = spec.bounds, body = mesh(shell(spec), [0, 0.06, -z, 1.08, y, z], cell, { mirror: true })
  if (cell > 0.05) return body
  const m = mesh(mirror, [0.74, 0.88, 0.4, 1.12, 1.09, 0.64], 0.0125)
  for (const side of [1, -1]) {
    const start = body.pos.length / 3
    for (let i = 0; i < m.pos.length; i += 3) {
      body.pos.push(m.pos[i] * side, m.pos[i + 1], m.pos[i + 2])
      body.nor.push(m.nor[i] * side, m.nor[i + 1], m.nor[i + 2])
    }
    for (let i = 0; i < m.index.length; i += 3) body.index.push(start + m.index[i], start + m.index[i + (side > 0 ? 1 : 2)], start + m.index[i + (side > 0 ? 2 : 1)])
  }
  return body
}
