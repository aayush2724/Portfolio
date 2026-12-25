// The whole city as plain data: roads, districts, lots and buildings. x runs east, z runs south to the sea, metres.
// Nothing here touches graphics, so movement, the map and the tests all read the same city.

/** A repeatable stream of random numbers. */
export function dice(seed) {
  let a = (seed * 2654435761) >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.range = (lo, hi) => lo + (hi - lo) * next()
  next.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * next())
  next.pick = (list) => list[Math.floor(next() * list.length)]
  next.chance = (p) => next() < p
  return next
}

export const AVENUES = Array.from({ length: 9 }, (_, i) => -480 + i * 120)
export const STREETS = Array.from({ length: 9 }, (_, j) => -540 + j * 90)
export const MAIN = 4 // the boulevard down the middle
export const BEACH = 8 // the road along the sand
export const WALK = 4.5 // pavement width
export const KERB = 0.16
/** Half the width of a road, kerb to kerb. */
export const aveHalf = (i) => (i === MAIN ? 13 : 8)
export const strHalf = (j) => (j === BEACH ? 10 : 7)
export const EDGE = { left: -480 - 8 - WALK, right: 480 + 8 + WALK, back: -540 - 7 - WALK, front: 180 + 10 + 9 }

/** One letter per block, north row first. */
const DISTRICTS = [
  "hhmmmmhh",
  "hhmoccmw",
  "hhcccccw",
  "huccpnmw",
  "hbcccsmw",
  "hhlammww",
  "ddmmmmww",
  "dddddddx",
]
const NAMES = { h: "Westhill", m: "Midtown", c: "Downtown", d: "Oceanside", w: "Dockside" }
export const SPECIAL = { o: "clock", u: "museum", b: "book", l: "lake", a: "home", s: "school", n: "radio", x: "light", p: "lab" }

export const blocks = DISTRICTS.flatMap((row, j) =>
  [...row].map((code, i) => {
    const x0 = AVENUES[i] + aveHalf(i) + WALK, x1 = AVENUES[i + 1] - aveHalf(i + 1) - WALK
    const z0 = STREETS[j] + strHalf(j) + WALK, z1 = STREETS[j + 1] - strHalf(j + 1) - WALK
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    return { i, j, code, x, z, x0, x1, z0, z1, w: x1 - x0, d: z1 - z0, special: SPECIAL[code], id: j * 8 + i }
  }),
)
export const districtAt = (x, z) => {
  if (z > EDGE.front) return z > 236 ? "Pacifica Bay" : "Golden Beach"
  if (z < EDGE.back) return "Aayush Hills"
  const i = Math.min(7, Math.max(0, Math.floor((x + 480) / 120))), j = Math.min(7, Math.max(0, Math.floor((z + 540) / 90)))
  const near = "hhmmccww"[i]
  return NAMES[DISTRICTS[j][i]] || NAMES[near]
}

// Facade styles, in the order the shader knows them.
export const STYLE = { glass: 0, brick: 1, stone: 2, ribbon: 3, deco: 4, hotel: 5, shed: 6, grid: 7, blank: 8 }
const TINTS = {
  glass: ["#7f98a8", "#6f8f94", "#8a8f98", "#7d8a77", "#5f7f9c", "#97897a"],
  brick: ["#a5563f", "#8f4a3a", "#b0694c", "#7d4538", "#a8765a", "#92584a", "#6d5148"],
  stone: ["#c9bda6", "#bdb6a8", "#d3c7ae", "#a9a59b", "#c4b196"],
  ribbon: ["#b9b7b0", "#a8a8a4", "#c7c0b2", "#8f9294", "#b3a898"],
  deco: ["#c7b394", "#b8a487", "#9c958a", "#c9c3b4", "#a8917a"],
  hotel: ["#f0d9c0", "#f3c9b6", "#bfe0d5", "#f4e6b9", "#c6d9ee", "#f1eee6", "#efc3cb"],
  grid: ["#dcd9d2", "#3d4145", "#c9c4bb", "#5a5046", "#e6e2da"],
  shed: ["#8b9196", "#7c8a90", "#a08a72", "#6f7f88", "#9a5f48", "#4f6f7c"],
  blank: ["#9a8f82"],
}
const FLOOR = { glass: 3.9, brick: 3.4, stone: 3.9, ribbon: 3.7, deco: 3.7, hotel: 3.4, shed: 6, grid: 3.6, blank: 3.5 }
const rect = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] // counter-clockwise seen from above, south side first

/** Cuts the corners off a rectangle, or rounds them when `steps` is more than one. */
function soften(x0, z0, x1, z1, r, steps = 1) {
  const out = []
  for (const [cx, cz, from] of [[x0 + r, z1 - r, 90], [x1 - r, z1 - r, 0], [x1 - r, z0 + r, -90], [x0 + r, z0 + r, 180]]) {
    const list = []
    for (let k = 0; k <= steps; k++) {
      const a = ((from + 90 - (90 * k) / steps) * Math.PI) / 180
      list.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
    }
    out.push(...list)
  }
  return out
}
const inset = (x0, z0, x1, z1, k) => [x0 + k, z0 + k, x1 - k, z1 - k]

/**
 * Turns a lot into a building: a stack of solids, each a footprint with a bottom, a top and a facade.
 * `fronts` says which sides face a pavement: n, s, e, w.
 */
export function massing(lot, r) {
  const { x0, z0, x1, z1, style, floors, fronts } = lot
  const f = FLOOR[style], ground = style === "shed" ? 0 : 5, tint = lot.tint || r.pick(TINTS[style]), seed = Math.floor(r() * 255)
  const solids = [], w = x1 - x0, d = z1 - z0
  const add = (poly, y0, y1, extra = {}) => solids.push({ poly, y0, y1, style, tint, seed, fronts, shop: y0 === 0 && style !== "shed", round: false, ...extra })
  const top = ground + floors * f
  if (style === "shed") add(rect(x0, z0, x1, z1), 0, floors * f, { roof: "gable" })
  else if (floors > 18) {
    const base = ground + r.int(1, 4) * f, m = Math.min(w, d)
    const podium = r.pick(["stone", "grid", "ribbon", style])
    add(rect(x0, z0, x1, z1), 0, base, { style: podium, tint: podium === style ? tint : r.pick(TINTS[podium]) })
    let box = inset(x0, z0, x1, z1, r.range(2.5, m * 0.13))
    // Long lots carry a tower on one side and a roof garden on the other.
    if (w > d * 1.35) box = r.chance(0.5) ? [box[0], box[1], box[0] + d * 0.95, box[3]] : [box[2] - d * 0.95, box[1], box[2], box[3]]
    const shape = r.pick(style === "glass" ? ["chamfer", "round", "steps", "plain", "chamfer"] : ["steps", "steps", "plain", "chamfer"])
    const size = Math.min(box[2] - box[0], box[3] - box[1])
    if (shape === "steps") {
      const cuts = [0.58, 0.82, 1]
      let y = base
      cuts.forEach((c, k) => {
        const y1 = base + Math.round((floors * c * f) / f) * f
        add(k === 1 && r.chance(0.5) ? soften(...box, 3) : rect(...box), y, y1)
        y = y1
        box = inset(...box, size * r.range(0.06, 0.1))
      })
    } else add(shape === "round" ? soften(...box, size * 0.3, 7) : shape === "chamfer" ? soften(...box, size * r.range(0.1, 0.24)) : rect(...box), base, base + floors * f, { round: shape === "round" })
    solids.at(-1).roof = r.pick(["crown", "mast", "plant", "fins"])
  } else {
    const corner = fronts.length > 1 && r.chance(0.35)
    add(corner ? soften(x0, z0, x1, z1, 3.2) : rect(x0, z0, x1, z1), 0, floors > 7 && r.chance(0.6) ? ground + Math.floor(floors * 0.65) * f : top)
    if (solids[0].y1 < top) add(rect(...inset(x0, z0, x1, z1, r.range(2, 3.5))), solids[0].y1, top)
    solids.at(-1).roof = r.pick(style === "brick" ? ["tank", "plant", "hut"] : ["plant", "hut", "plain"])
  }
  return { ...lot, solids, tint, height: solids.at(-1).y1 }
}

const CORE = { x: 10, z: -230 }
/** Splits a block into lots along its long sides and decides what stands on each. */
function divide(block) {
  const r = dice(block.id + 11), { x0, x1, z0, z1, code } = block, lots = []
  const rows = (columns, gap, make) => {
    const mid = (z0 + z1) / 2
    for (const side of ["n", "s"]) {
      const cuts = Array.from({ length: columns - 1 }, (_, k) => x0 + ((k + 1) * (x1 - x0)) / columns + r.range(-2.5, 2.5))
      const edges = [x0, ...cuts, x1]
      for (let k = 0; k < columns; k++) {
        const fronts = side + (k === 0 ? "w" : k === columns - 1 ? "e" : "")
        lots.push(make({ x0: edges[k], x1: edges[k + 1], z0: side === "n" ? z0 : mid + gap / 2, z1: side === "n" ? mid - gap / 2 : z1, fronts, side, k }))
      }
    }
  }
  const near = Math.hypot((block.x - CORE.x) / 1.15, block.z - CORE.z)
  if (code === "c") {
    const tall = () => Math.round(r.range(26, 44) * Math.max(0.62, 1.32 - near / 330))
    if (r.chance(0.45)) {
      const mid = block.x + r.range(-6, 6)
      lots.push({ x0, x1: mid - 3, z0, z1, fronts: "nsw", style: r.pick(["glass", "glass", "grid"]), floors: tall() })
      lots.push({ x0: mid + 3, x1, z0, z1, fronts: "nse", style: r.pick(["deco", "glass", "ribbon"]), floors: tall() })
    } else rows(2, 0, (l) => ({ ...l, style: r.pick(["glass", "deco", "glass", "ribbon", "grid", "stone"]), floors: r.chance(0.7) ? tall() : r.int(9, 16) }))
  } else if (code === "m") rows(r.int(3, 4), 0, (l) => ({ ...l, style: r.pick(["brick", "stone", "ribbon", "brick", "deco", "grid", "glass"]), floors: Math.max(3, Math.round(r.range(4, 13) * Math.max(0.55, 1.35 - near / 420))) }))
  else if (code === "d") rows(r.int(3, 4), 0, (l) => ({ ...l, style: r.pick(["hotel", "hotel", "hotel", "deco", "grid"]), floors: r.int(3, block.j === 7 ? 9 : 7) }))
  else if (code === "h") rows(r.int(3, 5), 7, (l) => ({ ...l, z0: l.side === "n" ? l.z0 + 4 : l.z0, z1: l.side === "s" ? l.z1 - 4 : l.z1, x0: l.x0 + (l.k ? 1.6 : 0), yard: true, style: r.pick(["brick", "hotel", "brick", "grid", "stone"]), floors: r.int(1, 3) }))
  else if (code === "w") {
    const cut = block.x + r.range(-14, 14)
    lots.push({ x0: x0 + 3, x1: cut - 6, z0: z0 + 4, z1: z1 - 4, fronts: "nsw", style: "shed", floors: r.int(1, 2) })
    lots.push({ x0: cut + 6, x1: x1 - 3, z0: z0 + 4, z1: r.chance(0.5) ? block.z : z1 - 4, fronts: "nse", style: r.pick(["shed", "shed", "brick"]), floors: r.int(1, 2) })
  }
  return lots.map((l, k) => massing({ ...l, block: block.id, key: block.id * 10 + k }, r))
}

export const buildings = blocks.flatMap((b) => (b.special ? [] : divide(b)))
