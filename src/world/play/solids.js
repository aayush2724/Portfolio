import { AVENUES, EDGE, KERB, STREETS, WALK, aveHalf, blocks, buildings, strHalf } from "../city/plan"
import { APRON, LOOKOUT, SEA, eachRoad, land, pillars } from "../city/land"
import { CAFE, MARINA, PIER, extrasSolid, hoardings, masses } from "../city/places"
import { SHIP, cranes, yard } from "../city/port"
import { things } from "../city/things"

// What the world feels like to a car or a walker: how high the ground is and what is in the way.

/** Metres from the kerb of a pavement slab with rounded corners; positive inside. */
const inset = (x, z, x0, z0, x1, z1, r) => {
  const a = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r
  return r - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0)
}
const LAWN = new Set(["h", "l", "a", "s", "x"])
const spot = { y: 0, kind: "road", road: null, across: 0, dx: 0, dz: 1 }

/**
 * The highest ground a thing at height `y` can stand on. `kind` is road, walk, grass, sand, wood or water;
 * `road` names the raised or hill road underfoot, if any. The answer object is reused: read it at once.
 */
export function groundAt(x, z, y = 0.5) {
  spot.road = null
  if (x > EDGE.left - 34 && x < EDGE.right + 34 && z > EDGE.back - 26 && z < EDGE.front) {
    spot.y = 0
    const i = Math.floor((x + 480) / 120), j = Math.floor((z + 540) / 90), inGrid = i >= 0 && i < 8 && j >= 0 && j < 8
    spot.kind = inGrid || (x > -488 && x < 488 && z > -547 && z < 190) ? "road" : z > 190 ? "walk" : x > 480 ? "road" : "grass"
    if (inGrid) {
      const b = blocks[j * 8 + i], k = inset(x, z, b.x0 - WALK, b.z0 - WALK, b.x1 + WALK, b.z1 + WALK, 5)
      if (k > 0) {
        spot.y = KERB
        spot.kind = k > WALK && LAWN.has(b.code) ? "grass" : "walk"
      }
    }
    if (Math.abs(x) < 2 && j >= 0 && j < 8 && inset(x, z, -2, STREETS[j] + strHalf(j) + 7, 2, STREETS[j + 1] - strHalf(j + 1) - 7, 1.6) > 0) (spot.y = KERB), (spot.kind = "grass")
  } else {
    spot.y = land(x, z)
    spot.kind = spot.y < SEA ? "water" : z > EDGE.front && spot.y < 3 ? "sand" : x > 480 && z > -425 ? "road" : "grass"
    const top = z < -890 ? Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) : 99
    if (top < LOOKOUT.r) deck(LOOKOUT.y + (top < 3.3 ? 0.13 : 0.02), y, "walk")
  }
  if (z > 190) {
    const p = Math.abs(x - PIER.x)
    if (Math.abs(x - CAFE.x) < CAFE.w / 2 + 6 && Math.abs(z - CAFE.z) < CAFE.d / 2 + 3.5) (spot.y = 0.3), (spot.kind = "wood")
    if (p < PIER.half && z > PIER.from - 6 && z < PIER.to) deck(Math.min(PIER.y, 0.02 + ((z - PIER.from + 6) / 20) * PIER.y), y)
    else if (p < 21 && z > PIER.to - 42 && z < PIER.to) deck(PIER.y, y)
    const m = Math.abs(x - MARINA.x)
    if ((m < 42 && z > 223.5 && z < 228.5) || (m < 3 && z > 201 && z < 225) || (z > 226 && z < MARINA.to && MARINA.docks.some((d) => Math.abs(x - MARINA.x - d) < 1.6))) deck(0, y)
  }
  eachRoad(x, z, (r, _i, _t, across, h, dx, dz) => {
    if (Math.abs(across) > r.half || h > y + 1.2 || h < spot.y - 0.3) return
    spot.y = Math.max(spot.y, h)
    spot.kind = "road"
    spot.road = r
    spot.across = across
    spot.dx = dx
    spot.dz = dz
  })
  return spot
}
const deck = (h, y, kind = "wood") => { if (h < y + 1.2 && h > spot.y) (spot.y = h), (spot.kind = kind) }

const CELL = 20
/** Everything that stands in the way, kept in squares of the map so a car only checks its own neighbourhood. */
class Solids {
  constructor() {
    this.cells = new Map()
    this.stamp = 0
  }

  add(solid) {
    const xs = solid.poly ? solid.poly.map((p) => p[0]) : [solid.x - solid.r, solid.x + solid.r], zs = solid.poly ? solid.poly.map((p) => p[1]) : [solid.z - solid.r, solid.z + solid.r]
    solid.seen = 0
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++)
      for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) {
        const key = i * 4096 + j
        if (!this.cells.has(key)) this.cells.set(key, [])
        this.cells.get(key).push(solid)
      }
    return solid
  }

  /** Calls `visit(solid, nx, nz, depth)` for each solid a circle overlaps; (nx, nz) is the way out. */
  touch(x, z, r, y, visit) {
    const stamp = ++this.stamp
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
        for (const s of this.cells.get(i * 4096 + j) || []) {
          if (s.seen === stamp || s.gone || y > s.y1 || y + 1.4 < s.y0) continue
          s.seen = stamp
          if (s.poly) polygon(s, x, z, r, visit)
          else {
            const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), depth = s.r + r - d
            if (depth > 0) visit(s, d ? dx / d : 1, d ? dz / d : 0, depth)
          }
        }
  }
}
function polygon(s, x, z, r, visit) {
  const { poly } = s, n = poly.length
  let inside = true, near = 1e9, nx = 0, nz = 0, wall = -1e9, wx = 0, wz = 0
  for (let i = 0; i < n; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n], ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez) || 1, px = x - ax, pz = z - az
    const out = (px * -ez + pz * ex) / l // metres outside this edge
    if (out > 0) inside = false
    if (out > wall) (wall = out), (wx = -ez / l), (wz = ex / l)
    const t = Math.max(0, Math.min(1, (px * ex + pz * ez) / (l * l))), dx = px - ex * t, dz = pz - ez * t, d = Math.hypot(dx, dz)
    if (d < near) (near = d), (nx = dx / (d || 1)), (nz = dz / (d || 1))
  }
  if (inside) visit(s, wx, wz, r - wall)
  else if (near < r) visit(s, nx, nz, r - near)
}
/** The corners of a box `w` wide and `d` deep, turned about its middle. */
export const turned = (x, z, w, d, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn)
  return [[-w, d], [w, d], [w, -d], [-w, -d]].map(([a, b]) => [x + (a * c + b * s) / 2, z + (-a * s + b * c) / 2])
}

/** Small things: radius or [width, depth], height, and the speed (m/s) above which a car sends them flying. */
const BODY = {
  lamp: { r: 0.16, h: 8, snap: 11 }, globe: { r: 0.14, h: 3.6, snap: 7 }, lampTwin: { r: 0.2, h: 8, snap: 14 }, signal: { r: 0.17, h: 6, snap: 13 }, hydrant: { r: 0.24, h: 0.9, snap: 6 }, bin: { r: 0.33, h: 1, snap: 2 }, bench: { box: [1.9, 0.6], h: 0.9, snap: 7 },
  meter: { r: 0.08, h: 1.4, snap: 4 }, post: { box: [0.6, 0.5], h: 1.3, snap: 6 }, shelter: { box: [4.1, 1.5], h: 2.6 }, bollard: { r: 0.12, h: 1, snap: 9 }, planter: { box: [1.5, 0.7], h: 1.1 }, table: { r: 0.55, h: 1, snap: 1 }, kiosk: { box: [1.3, 0.3], h: 2.5, snap: 9 },
  cabinet: { box: [1, 0.5], h: 1.3, snap: 8 }, cone: { r: 0.2, h: 0.7, snap: 0 }, barrier: { box: [1.8, 0.4], h: 1.1, snap: 2 }, container: { box: [2.44, 12.1], h: 2.6 }, pole: { r: 0.18, h: 10 }, tree: { r: 0.2, h: 6 }, palm: { r: 0.24, h: 9 }, parasol: { r: 0.9, h: 2, snap: 1 }, hut: { box: [3.6, 3.6], h: 5 },
}
export const solids = new Solids()
for (const b of [...buildings, ...masses]) for (const s of b.solids) if (s.y0 < 1.5 && !s.bare) solids.add({ poly: s.poly, y0: -1, y1: s.y1 })
extrasSolid.forEach((s) => solids.add({ ...s }))
for (const [kind, list] of Object.entries(things)) {
  const { r, box, h, snap } = BODY[kind]
  list.forEach((t, index) => {
    const y = t.y ?? 0, k = t.scale ?? 1, body = { kind, index, snap, y0: y - 0.5, y1: y + h, at: t }
    solids.add(box ? { ...body, poly: turned(t.x, t.z, box[0], box[1], t.turn ?? 0) } : { ...body, x: t.x, z: t.z, r: r * k })
  })
}
for (const p of pillars) for (const o of p.legs) solids.add({ poly: turned(p.x + p.nx * o, p.z + p.nz * o, 1.7, 1.7, p.turn), y0: -9, y1: p.road.points[p.i][1] - 1.5 }) // up to the deck it carries
for (const c of cranes) for (const u of [-9, 6]) for (const v of [-8, 8]) solids.add({ x: c.x + u, z: c.z + v, r: 1.2, y0: -1, y1: 30 })
for (const [x, foot, z, turn, w] of hoardings) for (const s of [-1, 1]) solids.add({ x: x + Math.cos(turn) * s * w * 0.3, z: z - Math.sin(turn) * s * w * 0.3, r: 0.32, y0: -1, y1: foot + 9 })
for (const s of [-1, 1]) for (const z of [PIER.from + 2]) solids.add({ x: PIER.x + s * (PIER.half - 0.4), z, r: 0.6, y0: -1, y1: 10 })
for (let k = 0; k < 6; k++) solids.add({ poly: turned(PIER.x + (k % 2 ? 1 : -1) * (PIER.half - 2.6), PIER.from + 30 + k * 11, 2.6, 4.6, 0), y0: 0, y1: PIER.y + 3.5 })
solids.add({ poly: turned(PIER.x, PIER.wheel, 25, 13, 0), y0: 0, y1: 40 })
solids.add({ poly: turned(MARINA.x - 15, 207, 8, 5, 0), y0: -1, y1: 4 })
solids.add({ poly: turned(SHIP.x, SHIP.z, 26, 160, 0), y0: -5, y1: 14 })
for (let k = 0; k < 32; k++) {
  const a = ((k + 0.5) / 32) * Math.PI * 2, off = a - LOOKOUT.gate
  if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.5) solids.add({ poly: turned(LOOKOUT.x + Math.cos(a) * (LOOKOUT.r - 0.1), LOOKOUT.z + Math.sin(a) * (LOOKOUT.r - 0.1), 2.6, 0.4, Math.PI / 2 - a), y0: LOOKOUT.y - 1, y1: LOOKOUT.y + 1 })
}
export { yard }

/** Walls along raised roads, the pier's rails and the edge of the world. Calls `visit(nx, nz, depth)`. */
export function rails(x, z, r, y, visit) {
  let on = false
  eachRoad(x, z, (road, i, _t, across, h, dx, dz) => {
    if (!road.raised || h - y > 1.6 || y - h > 7) return
    const a = Math.abs(across), side = Math.sign(across) || 1
    if (a < road.half + 1.2) on = true
    if (road.median && a < 0.32 + r) return visit(-dz * side, dx * side, 0.32 + r - a)
    const over = a - (road.half - 0.55 - r)
    if (over > 0 && a < road.half + 1.2 && road.walls[i][side > 0 ? 1 : 0]) visit(dz * side, -dx * side, over)
  })
  if (y > 1 && y < 6 && Math.abs(x - PIER.x) < 24 && z > PIER.from + 12 && z < PIER.to + 4) {
    const wide = z > PIER.to - 42 - r && z < PIER.to + 3 ? 21 : PIER.half, side = Math.sign(x - PIER.x) || 1, over = Math.abs(x - PIER.x) + r + 0.15 - wide
    if (over > 0) visit(-side, 0, over)
    if (z + r > PIER.to - 0.2) visit(0, -1, z + r - PIER.to + 0.2)
    return
  }
  if (on) return
  // Quays end at a low steel edge; the hills simply get too steep, but nobody may leave the map.
  if (z < EDGE.front + 2 && z > -424 && x > 500 && x + r > APRON.right - 0.6) visit(-1, 0, x + r - APRON.right + 0.6)
  if (x > 560 && z + r > EDGE.front - 0.8 && z < EDGE.front + 4) visit(0, -1, z + r - EDGE.front + 0.8)
  if (Math.abs(x) > 1150) visit(-Math.sign(x), 0, Math.abs(x) - 1150)
  if (z < -1350) visit(0, 1, -1350 - z)
}

/** Whether a round thing may stand here, for placing the player and for tests. */
export function free(x, z, r = 1, y) {
  const g = groundAt(x, z, y ?? 0.6), level = g.y
  let ok = g.kind !== "water"
  solids.touch(x, z, r, level + 0.2, () => (ok = false))
  rails(x, z, r, level, (_a, _b, depth) => { if (depth > 0.01) ok = false })
  return ok
}
export { AVENUES, aveHalf }
