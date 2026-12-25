import { AVENUES, EDGE, STREETS, dice } from "./plan"

// The land the city sits on, and the roads that leave the grid. Pure numbers: movement and pictures share them.

export const SEA = -0.9 // height of the water
export const SHORE = 236 // where the sand meets it
export const APRON = { left: -566, right: 640, back: -632 } // flat ground around the grid; the port fills the east

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x))
const lattice = (() => { const r = dice(31); return Float32Array.from({ length: 4096 }, () => r()) })()
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
  const at = (a, b) => lattice[((a & 63) * 64 + (b & 63)) & 4095]
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
}
const rough = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 9, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 5) * 0.17

/** Height of bare land, before roads are cut into it. */
function hills(x, z) {
  const north = APRON.back - z, west = APRON.left - x, east = x - APRON.right, south = z - EDGE.front
  if (south > 0) {
    // Sand slopes under the water; headlands close the bay on the west.
    const head = smooth(620, 900, -x) * (1 - smooth(60, 520, south))
    const sand = -0.12 - 0.84 * smooth(0, 40, south) - 11 * smooth(38, 190, south), quay = smooth(545, 600, x)
    return sand * (1 - quay) - 11 * quay * smooth(0, 3, south) + (x < 0 ? head * (26 + 40 * rough(x * 0.006, z * 0.006)) : 0)
  }
  if (north <= 0 && west <= 0 && east <= 0) return -0.05
  const ridge = rough(x * 0.0042 + 3, z * 0.0042), fine = rough(x * 0.02, z * 0.02) - 0.5
  let y = -0.05
  if (north > 0) y = Math.max(y, smooth(0, 520, north) * (70 + 190 * ridge * smooth(100, 700, north)) + fine * 15 * smooth(20, 160, north))
  if (west > 0) y = Math.max(y, smooth(0, 420, west) * (30 + 110 * ridge) + fine * 10 * smooth(20, 120, west))
  // The east side is the harbour: land drops into deep water south of the hills.
  if (east > 0) y = z > -420 ? Math.min(y, -11) * smooth(0, 3, east) : Math.max(y, smooth(0, 420, east) * (30 + 90 * ridge)) * smooth(-420, -520, z) - 11 * (1 - smooth(-420, -520, z)) * smooth(0, 3, east)
  return y
}

/** Points along a smooth line through `knots` ([x, y, z]), about `step` metres apart. */
export function trail(knots, step = 8, closed = false) {
  const n = knots.length, raw = [], get = (i) => (closed ? knots[(i + n) % n] : knots[clamp(i, 0, n - 1)])
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < 40; k++) {
      const t = k / 40, [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
      raw.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)))
    }
  raw.push([...(closed ? raw[0] : knots[n - 1])])
  let total = 0
  const far = raw.map((p, i) => (total += i ? Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1], p[2] - raw[i - 1][2]) : 0))
  const count = Math.max(2, Math.round(total / step)), out = []
  for (let i = 0, k = 0; i <= count; i++) {
    const s = (i / count) * total
    while (k < raw.length - 2 && far[k + 1] < s) k++
    const t = (s - far[k]) / (far[k + 1] - far[k] || 1)
    out.push([0, 1, 2].map((q) => raw[k][q] + (raw[k + 1][q] - raw[k][q]) * t))
  }
  return out
}

const X = 531, N = -592
/** The ring road: raised round three sides of town, then out across the bay on the bridge. */
const ring = trail([
  [-X, 8, -480], [-X, 8, -300], [-X, 8, -120], [-X, 8, 60], [-522, 11, 200], [-462, 18, 318], [-330, 26, 376], [-170, 30, 396], [0, 31, 400], [170, 30, 396], [330, 26, 376], [462, 18, 318], [522, 11, 200],
  [X, 8, 60], [X, 8, -120], [X, 8, -300], [X, 8, -480], [498, 8, -566], [420, 8, N], [240, 8, N], [0, 8, N], [-240, 8, N], [-420, 8, N], [-498, 8, -566],
], 10, true)

/** The way up to the sign: starts where the boulevard ends and climbs in hairpins. */
const climb = [[0, -548], [0, -600], [8, -650], [70, -690], [170, -700], [250, -730], [262, -776], [200, -806], [90, -806], [-30, -812], [-130, -836], [-160, -880], [-110, -916], [0, -918], [70, -914]]
const hillRoad = (() => {
  const flat = trail(climb.map(([x, z]) => [x, 0, z]), 7), raw = flat.map(([x, , z]) => (z > -640 ? 0 : hills(x, z)))
  // Averaging the slope keeps the climb steady enough for a car.
  let y = raw
  for (let k = 0; k < 140; k++) y = y.map((v, i) => (i < 6 ? 0.02 : i === y.length - 1 ? (y[i - 1] + v) / 2 : (y[i - 1] + v * 2 + y[i + 1]) / 4))
  return flat.map(([x, , z], i) => [x, y[i], z])
})()

const ramp = (side, z0, z1, j) => {
  const x = side * 511.5, end = STREETS[j], d = z1 - z0
  // It moves clear of the ring road's deck first and only then goes down.
  return trail([[side * (X - 9.5), 8, z0], [side * (X - 12), 8, z0 + d * 0.14], [side * (X - 17), 7.7, z0 + d * 0.31], [x, 5.8, z0 + d * 0.48], [x, 2, z0 + d * 0.78], [x, 0.12, z1], [side * 504, 0.02, end], [side * 491, 0.02, end]], 6)
}
/** `half` is half the width, `lanes` per direction, `raised` roads stand on pillars and have walls. */
export const ribbons = [
  { name: "ring", points: ring, half: 13, lanes: 3, raised: true, median: true, closed: true },
  { name: "hill", points: hillRoad, half: 5, lanes: 1, raised: false },
  { name: "west", points: ramp(-1, -20, -164, 4), half: 4, lanes: 0, raised: true, ramp: true },
  { name: "east", points: ramp(1, -20, -164, 4), half: 4, lanes: 0, raised: true, ramp: true },
  { name: "west in", points: ramp(-1, -470, -286, 3), half: 4, lanes: 0, raised: true, ramp: true },
  { name: "east in", points: ramp(1, -470, -286, 3), half: 4, lanes: 0, raised: true, ramp: true },
]

/** The direction across a road at point `i`, pointing to its right-hand edge when walking along it. */
export const across = (points, i, closed) => {
  const n = points.length, a = points[i ? i - 1 : closed ? n - 2 : 0], b = points[i < n - 1 ? i + 1 : closed ? 1 : n - 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
  return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]
}

/** Pillars under the raised roads: { road, i, x, z, turn, legs }, legs being offsets across the road. */
export const pillars = ribbons.flatMap((r) => {
  const out = []
  let step = 0
  if (!r.raised) return out
  r.points.slice(1).forEach((q, i) => {
    const p = r.points[i], span = r.name === "ring" && Math.abs(p[0]) < 200 && p[2] > 300 // the bridge hangs free here
    step += Math.hypot(q[0] - p[0], q[2] - p[2])
    if (step <= (r.ramp ? 26 : 40) || p[1] <= 2.4 || span) return
    step = 0
    const [nx, nz] = across(r.points, i, r.closed)
    if (p[2] < -560 && Math.abs(p[0]) < 24) return // the boulevard passes under here
    out.push({ road: r, i, x: p[0], z: p[2], turn: -Math.atan2(nz, nx), nx, nz, legs: r.ramp ? [0] : [-r.half * 0.48, r.half * 0.48] })
  })
  return out
})

/** Lamps down the middle of the ring road, over the pools of light the deck paints. */
export function roadLamps() {
  const out = [], { points } = ribbons[0]
  let along = 0
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), k = Math.floor((along - 20) / 40) + 1, t = (k * 40 + 20 - along) / l
    if (t >= 0 && t < 1) {
      const [nx, nz] = across(points, i, true)
      out.push({ x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t + 0.85, z: p[2] + (q[2] - p[2]) * t, turn: Math.atan2(nx, nz), scale: 1.15 })
    }
    along += l
  }
  return out
}

/** Finds road pieces near a point quickly. */
const GRID = 24
const pieces = new Map()
for (const r of ribbons)
  for (let i = 0; i < r.points.length - 1; i++) {
    const a = r.points[i], b = r.points[i + 1], reach = r.half + 14
    for (let gx = Math.floor((Math.min(a[0], b[0]) - reach) / GRID); gx <= Math.floor((Math.max(a[0], b[0]) + reach) / GRID); gx++)
      for (let gz = Math.floor((Math.min(a[2], b[2]) - reach) / GRID); gz <= Math.floor((Math.max(a[2], b[2]) + reach) / GRID); gz++) {
        const key = gx * 4096 + gz
        if (!pieces.has(key)) pieces.set(key, [])
        pieces.get(key).push([r, i, a, b])
      }
  }
/** Calls `visit(ribbon, i, along, across, height, dirx, dirz)` once per road beside (x, z); `across` is signed metres from its middle. */
export function eachRoad(x, z, visit) {
  const list = pieces.get(Math.floor(x / GRID) * 4096 + Math.floor(z / GRID))
  if (!list) return
  // Pieces of one road follow each other in the list; the nearest one speaks for it.
  for (let k = 0; k < list.length; ) {
    const road = list[k][0]
    let best = null, near = 1e9, raw = 0
    for (; k < list.length && list[k][0] === road; k++) {
      const [, , a, b] = list[k], dx = b[0] - a[0], dz = b[2] - a[2], t = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), c = clamp(t), d = Math.hypot(x - a[0] - dx * c, z - a[2] - dz * c)
      if (d < near) (near = d), (best = list[k]), (raw = t)
    }
    // Past the open end of a road there is no road.
    if (!road.closed && ((raw < -0.04 && best[1] === 0) || (raw > 1.04 && best[1] === road.points.length - 2))) continue
    const at = clamp(raw)
    const [r, i, a, b] = best, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1
    visit(r, i, at, ((x - a[0]) * -dz + (z - a[2]) * dx) / l, a[1] + (b[1] - a[1]) * at, dx / l, dz / l)
  }
}

/**
 * Which edges of each raised road have a wall, as [left, right] per piece. Walls open where a ramp joins the
 * ring road and end where a ramp meets the street. Left is negative `across`.
 */
for (const r of ribbons)
  r.walls = r.points.slice(1).map((b, i) => {
    if (!r.raised) return [false, false]
    const a = r.points[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l
    return [-1, 1].map((side) => {
      const x = (a[0] + b[0]) / 2 + nx * side * (r.half - 0.3), z = (a[2] + b[2]) / 2 + nz * side * (r.half - 0.3), y = (a[1] + b[1]) / 2
      let open = r.ramp && y < 0.75
      eachRoad(x, z, (o, _i, _t, across, h) => { if (o !== r && (o.ramp || r.ramp) && Math.abs(h - y) < 0.9 && Math.abs(across) < o.half + (r.ramp ? -0.6 : 0.8)) open = true })
      return !open
    })
  })

/** A round terrace where the hill road ends, high over the city. */
export const LOOKOUT = { x: 81, z: -909.5, y: hillRoad.at(-1)[1], r: 13, gate: Math.atan2(-4.5, -11) }

/** Height of the land itself, with the hill road and the lookout cut into it. */
export function land(x, z) {
  let y = hills(x, z)
  if (z < -590 && z > -960 && x > -260 && x < 360) {
    let near = 99, level = 0
    eachRoad(x, z, (r, _i, _t, across, h) => { if (r.name === "hill" && Math.abs(across) < near) (near = Math.abs(across)), (level = h) })
    if (near < 19) y = level - 0.06 + (y - level) * smooth(5.6, 19, near)
    const d = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z), floor = LOOKOUT.y - 0.25
    if (d < LOOKOUT.r + 20 && y > floor) y = floor + (y - floor) * smooth(LOOKOUT.r + 7, LOOKOUT.r + 20, d)
  }
  return y
}
/** Where the sign stands, facing the city. */
export const SIGN_SPOT = { x: 0, z: -934, y: land(0, -934) }
export const outsideGrid = (x, z) => x < EDGE.left || x > EDGE.right || z < EDGE.back || z > EDGE.front
export { AVENUES }
