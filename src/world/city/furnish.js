import { AVENUES, BEACH, KERB, MAIN, STREETS, WALK, aveHalf, blocks, dice, strHalf } from "./plan"

// Where every lamp, tree, bench and traffic light stands. Plain data, shared by the picture and the collisions.

const TURN = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 } // which way +z points for each side of a block

/** Seconds into the light cycle at a crossing. Neighbours are offset so a steady driver catches a green wave. */
const CYCLE = 26
export const phase = (i, j, time) => (((time + i * 6.5 + j * 4) % CYCLE) + CYCLE) % CYCLE
/** The light shown to traffic along an avenue (`ns`) or a street at crossing (i, j): "go", "slow" or "stop". */
export function light(i, j, ns, time) {
  const t = (phase(i, j, time) + (ns ? 0 : CYCLE / 2)) % CYCLE
  return t < 10 ? "go" : t < 12 ? "slow" : "stop"
}

export function furnish() {
  const out = { lamp: [], lampTwin: [], globe: [], signal: [], hydrant: [], bin: [], bench: [], meter: [], post: [], shelter: [], bollard: [], planter: [], table: [], kiosk: [], cabinet: [], cone: [], barrier: [], container: [], pole: [], tree: [], palm: [] }
  const put = (kind, x, z, turn = 0, more = {}) => out[kind].push({ x, y: KERB, z, turn, ...more })

  for (const b of blocks) {
    const r = dice(b.id + 700), { code } = b
    const x0 = b.x0 - WALK, x1 = b.x1 + WALK, z0 = b.z0 - WALK, z1 = b.z1 + WALK
    const sides = [["s", (t) => [x0 + t, z1 - 0.85], x1 - x0, b.j + 1 === BEACH], ["n", (t) => [x0 + t, z0 + 0.85], x1 - x0, false], ["e", (t) => [x1 - 0.85, z0 + t], z1 - z0, b.i + 1 === MAIN], ["w", (t) => [x0 + 0.85, z0 + t], z1 - z0, b.i === MAIN]]
    for (const [side, at, length, grand] of sides) {
      const turn = TURN[side], avenue = side === "e" || side === "w"
      const palms = grand || code === "d" || (avenue && b.j > 5)
      const green = { h: 1, m: 0.55, c: 0.6, d: 1, w: 0.12, l: 1, a: 1, s: 1, u: 1 }[code] ?? 0.6
      for (let t = 9; t < length - 6; t += 29) put("lamp", ...at(t), turn)
      for (let t = 14.5; t < length - 9; t += 9.7) {
        if (Math.abs(((t - 9) % 29) - 14.5) > 12.4 || !r.chance(green)) continue
        put(palms ? "palm" : "tree", ...at(t), r() * 6.28, { scale: r.range(0.82, 1.22), stretch: r.range(0.9, 1.15), kind: r.int(0, 2) })
      }
      put("hydrant", ...at(5.8 + r() * 2), turn)
      put("bin", ...at(length - 7.4), turn)
      if (r.chance(0.55)) put("post", ...at(length - 9.2), turn)
      if (r.chance(0.5)) put("cabinet", ...at(length * 0.5 + 3.1), turn + Math.PI)
      if (!avenue && code !== "w" && code !== "h") for (let t = 12; t < length - 12; t += 6.2) if (r.chance(0.7)) put("meter", ...at(t + 1.7), turn)
      if (code === "m" || code === "c" || code === "d") {
        const [bx, bz] = at(length * r.range(0.3, 0.7))
        put("bench", bx, bz, turn + Math.PI)
        // Halfway between two trees, and never where a lamp stands.
        const between = (t) => { const k = Math.round((t - 19.35) / 9.7); return at(19.35 + 9.7 * (k % 3 === 2 ? k + 1 : k)) }
        if (r.chance(0.35)) put("kiosk", ...between(length * 0.34), turn + Math.PI / 2)
        if (r.chance(0.3)) put("shelter", ...between(length * 0.62), turn)
        const inward = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] }[side]
        for (let t = 16; t < length - 16; t += r.range(9, 24)) {
          const [x, z] = at(t), k = WALK - 1.7
          if (code !== "c" && r.chance(0.32)) { put("table", x + inward[0] * k, z + inward[1] * k, r() * 6); put("table", x + inward[0] * k + (avenue ? 0 : 2.9), z + inward[1] * k + (avenue ? 2.9 : 0), r() * 6) }
          else if (r.chance(0.4)) put("planter", x + inward[0] * (k + 0.6), z + inward[1] * (k + 0.6), turn)
        }
      }
      if (code === "h" && !avenue) for (let t = 24; t < length; t += 48) put("pole", ...at(t - 2.4), turn)
      if (code === "c") for (const t of [4.6, length - 4.6]) put("bollard", ...at(t), 0)
    }
    if (code === "w") {
      const n = r.int(2, 6)
      for (let k = 0; k < n; k++) {
        const x = b.x + r.range(-3.4, 3.4), z = b.z0 + 9 + ((k * 13.2) % (b.d - 18)), tint = r.pick(["#9c3b2c", "#2d5b7d", "#3c6b4a", "#b08a34", "#6a6f73", "#7a3f63"])
        put("container", x, z, r.range(-0.03, 0.03), { tint })
        if (r.chance(0.4)) out.container.push({ x: x + r.range(-0.1, 0.1), y: KERB + 2.6, z, turn: 0, tint: r.pick(["#9c3b2c", "#2d5b7d", "#6a6f73"]) })
      }
    }
  }
  // The boulevard's middle: palms between tall double lamps.
  for (let j = 0; j < STREETS.length - 1; j++) {
    const from = STREETS[j] + strHalf(j) + 10, to = STREETS[j + 1] - strHalf(j + 1) - 10
    for (let k = 0; k <= 6; k++) {
      const z = from + ((to - from) * k) / 6
      if (k % 3 === 0) put("lampTwin", 0, z, Math.PI / 2)
      else put("palm", 0, z, k * 2.1 + j, { scale: 1.05 + ((j * 7 + k * 3) % 5) * 0.05, kind: (j + k) % 3 })
    }
  }
  // Each crossing has four masts, one on the far right corner of every approach.
  for (let i = 0; i < AVENUES.length; i++)
    for (let j = 0; j < STREETS.length; j++) {
      const a = aveHalf(i) + 1.1, s = strHalf(j) + 1.1, x = AVENUES[i], z = STREETS[j]
      const north = j > 0, south = j < BEACH, west = i > 0, east = i < AVENUES.length - 1
      const mast = (px, pz, turn, ns) => put("signal", px, pz, turn, { i, j, ns, scale: i === MAIN && ns ? 1.25 : 1 })
      if (south) mast(x + a, z - s, 0, true) // seen by cars heading north
      if (north) mast(x - a, z + s, Math.PI, true)
      if (west) mast(x + a, z + s, -Math.PI / 2, false) // heading east
      if (east) mast(x - a, z - s, Math.PI / 2, false)
    }
  return out
}

/** Every light that falls on the ground at night, for the baked lamp map. */
export function lights(things, buildings) {
  const out = [], warm = [2.9, 1.7, 0.84], white = [2.1, 2, 1.75]
  for (const l of things.lamp) out.push({ x: l.x, z: l.z, dx: Math.sin(l.turn) * 2.3, dz: Math.cos(l.turn) * 2.3, r: 17, color: (Math.round(l.x / 120) + Math.round(l.z / 90)) % 3 ? warm : white })
  for (const l of things.lampTwin) for (const s of [1, -1]) out.push({ x: l.x, z: l.z, dx: s * 3, r: 20, color: warm })
  for (const t of things.table) out.push({ x: t.x, z: t.z, r: 4.5, color: [1.15, 0.51, 0.18] })
  for (const l of things.globe) out.push({ x: l.x, z: l.z, r: 9, color: [1.5, 0.98, 0.52] })
  for (const b of buildings)
    for (const s of b.solids) {
      if (!s.shop) continue
      const r = dice(b.key + 90)
      s.poly.forEach(([ax, az], i) => {
        const [bx, bz] = s.poly[(i + 1) % s.poly.length], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l
        if (l < 6 || !["s", "n", "e", "w"].some((f) => b.fronts.includes(f) && { s: nz, n: -nz, e: nx, w: -nx }[f] > 0.5)) return
        for (let k = 0; k < Math.round(l / 7); k++) {
          const t = (k + 0.5) / Math.round(l / 7), hue = r.pick([[0.62, 0.52, 0.4], [0.62, 0.52, 0.4], [0.6, 0.58, 0.55], [0.9, 0.16, 0.34], [0.14, 0.5, 0.85], [0.5, 0.2, 0.9], [0.95, 0.42, 0.1]])
          out.push({ x: ax + (bx - ax) * t + nx * 1.6, z: az + (bz - az) * t + nz * 1.6, r: 6.5, color: hue.map((v) => v * 1.25) })
        }
      })
    }
  return out
}
