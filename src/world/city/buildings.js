import { STYLE, dice } from "./plan"
import { things } from "./things"

// Everything on a building that sticks out: roofs, parapets, cornices, balconies, tanks, masts.

const edges = (poly) => poly.map((a, i) => [a, poly[(i + 1) % poly.length]])
/** Grows (or shrinks) a convex footprint by `k` metres. */
export function grow(poly, k) {
  const n = poly.length
  return poly.map(([x, z], i) => {
    const [px, pz] = poly[(i + n - 1) % n], [qx, qz] = poly[(i + 1) % n]
    const a = Math.hypot(x - px, z - pz) || 1, b = Math.hypot(qx - x, qz - z) || 1
    const ax = -(z - pz) / a, az = (x - px) / a, bx = -(qz - z) / b, bz = (qx - x) / b, m = 1 + ax * bx + az * bz
    return [x + ((ax + bx) / m) * k, z + ((az + bz) / m) * k]
  })
}
const cap = (b, poly, y, down) => {
  const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]), k = down ? -1 : 1
  const first = b.point(c[0], y, c[1], 0, k, 0)
  poly.forEach(([x, z]) => b.point(x, y, z, 0, k, 0))
  poly.forEach((_, i) => { const p = first + 1 + i, q = first + 1 + ((i + 1) % poly.length); b.index.push(first, ...(down ? [q, p] : [p, q])) })
}
/** A band around a footprint, from `y0` to `y1`, reaching `out` beyond it and `into` inside it. */
export function ring(b, poly, y0, y1, out, into = 0) {
  const outer = grow(poly, out), inner = grow(poly, -into)
  outer.forEach((p, i) => {
    const q = outer[(i + 1) % outer.length], s = inner[i], t = inner[(i + 1) % inner.length]
    b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]])
    b.quad([p[0], y1, p[1]], [q[0], y1, q[1]], [t[0], y1, t[1]], [s[0], y1, s[1]])
    if (into) b.quad([t[0], y0, t[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [t[0], y1, t[1]])
    else b.quad([s[0], y0, s[1]], [t[0], y0, t[1]], [q[0], y0, q[1]], [p[0], y0, p[1]])
  })
}
const FACE = { s: [0, 1], e: [1, 0], n: [0, -1], w: [-1, 0] }
export const facing = (nx, nz, fronts) => [...fronts].some((f) => FACE[f][0] * nx + FACE[f][1] * nz > 0.5)

/** An air conditioner, seen on every flat roof. */
const cooler = (b, x, y, z, s, turn) => {
  b.move(x, y, z, turn).paint("#8d9193", { rough: 0.55, metal: 0.4 }).box(0, 0.25, 0, 2.2 * s, 1.3 * s, 1.5 * s)
  b.paint("#33383b", { rough: 0.8 }).tube([0.45 * s, 0.25 + 1.3 * s, 0], [0.45 * s, 0.37 + 1.3 * s, 0], 0.5 * s, 0.5 * s, 10)
  b.box(-0.6 * s, 0.3, 0.755 * s, 0.7 * s, 1.0 * s, 0.02, "b").move()
}

/** Adds one building: its walls to `walls`, the rest to `b`. */
export function raise(building, walls, b) {
  const r = dice(building.key + 5), { solids, fronts } = building, tower = building.floors > 18
  const lift = 0.16 // the pavement they stand on
  solids.forEach((s, k) => {
    const last = k === solids.length - 1, y1 = s.y1 + lift, trim = s.style === STYLE.glass ? "#6c757c" : s.tint
    walls.solid({ ...s, style: STYLE[s.style], y0: s.y0 + (k ? lift : 0), y1, foot: lift, lit: 128 }, (nx, nz) => (tower || s.bare || s.style === "shed" || facing(nx, nz, fronts) ? "front" : "back"))
    if (s.style === "shed") return gable(b, s, y1, r)
    if (s.bare) return // glass set into something drawn elsewhere
    b.move().paint("#6f6a62", { rough: 0.95, surface: "roof" })
    cap(b, s.poly, y1)
    b.paint(trim, { rough: 0.85, surface: s.style === "brick" ? undefined : "plaster" })
    const h = s.style === "glass" ? 1.4 : 0.95
    ring(b, s.poly, y1, y1 + h, s.style === "glass" ? 0.02 : 0.06, 0.3)
    if (["brick", "stone", "deco"].includes(s.style)) {
      ring(b, s.poly, y1 - 0.75, y1 - 0.45, 0.24)
      ring(b, s.poly, y1 - 0.45, y1 - 0.05, 0.5)
      ring(b, s.poly, y1 - 0.05, y1 + 0.12, 0.62, 0.3)
    }
    if (s.shop) {
      b.paint(trim, { rough: 0.8, surface: "stone" })
      ring(b, s.poly, 4.55, 4.95, 0.22)
      ring(b, s.poly, 4.35, 4.55, 0.1)
      if (s.awnings !== false) awnings(b, s, fronts, dice(building.key + 17), lift)
    }
    if (s.style === "hotel" && s.y1 - s.y0 > 8) balconies(b, s, fronts, r, lift)
    if (last) roof(b, s, y1, r, tower)
    else if (tower && k === 0) garden(b, s, y1, r)
  })
}

const CLOTH = ["#7d2a22", "#24493c", "#22384f", "#a5803c", "#34363a", "#9a4a32", "#5a2f4a"]
/** Cloth roofs over some of the shops, counted off the way the facade shader does it. Never above a table's own parasol. */
function awnings(b, s, fronts, r, lift) {
  for (const [[ax, az], [bx, bz]] of edges(s.poly)) {
    const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx
    if (l < 6 || !facing(nx, nz, fronts)) continue
    const n = Math.max(1, Math.floor(l / 6.8 + 0.5)), w = l / n - 0.5, out = 1.3
    for (let k = 0; k < n; k++) {
      const x = ax + (tx * (k + 0.5) * l) / n, z = az + (tz * (k + 0.5) * l) / n, dye = r.pick(CLOTH), strips = r.chance(0.5) ? 1 : Math.round(w / 1.26) * 2 + 1
      if (r.chance(0.55) || things.table.some((t) => Math.hypot(t.x - x, t.z - z) < w / 2 + 2.4)) continue
      b.move(x, lift, z, Math.atan2(nx, nz))
      for (let i = 0; i < strips; i++) {
        const p = -w / 2 + (w * i) / strips, q = p + w / strips
        b.paint(i % 2 ? "#d9d2c2" : dye, { rough: 0.92 })
        b.quad([p, 2.62, out], [q, 2.62, out], [q, 3.22, 0], [p, 3.22, 0]).quad([q, 2.61, out], [p, 2.61, out], [p, 3.21, 0], [q, 3.21, 0])
        b.quad([p, 2.36, out], [q, 2.36, out], [q, 2.62, out], [p, 2.62, out]).quad([q, 2.36, out - 0.01], [p, 2.36, out - 0.01], [p, 2.62, out - 0.01], [q, 2.62, out - 0.01])
      }
      b.paint(dye, { rough: 0.92 }).quad([w / 2, 2.62, out], [w / 2, 2.62, 0], [w / 2, 3.22, 0], [w / 2, 3.22, 0]).quad([-w / 2, 2.62, 0], [-w / 2, 2.62, out], [-w / 2, 3.22, 0], [-w / 2, 3.22, 0])
    }
  }
}

function balconies(b, s, fronts, r, lift) {
  const rail = r.pick(["glass", "bars", "wall"]), floors = Math.floor((s.y1 - 5) / 3.4 + 0.01), pale = "#ece7dc"
  for (const [[ax, az], [bx, bz]] of edges(s.poly)) {
    const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx
    if (l < 6 || !facing(nx, nz, fronts)) continue
    const n = Math.max(1, Math.floor(l / 3.7 + 0.5)), w = l / n, group = r.pick([1, 1, 2, n]), turn = Math.atan2(nx, nz)
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < n; k += group) {
        const wide = Math.min(group, n - k) * w - 0.5, at = (k + Math.min(group, n - k) / 2) * w
        b.move(ax + tx * at, 5 + f * 3.4 + lift, az + tz * at, turn).paint(pale, { rough: 0.85 }).box(0, -0.12, 0.62, wide, 0.16, 1.3)
        if (rail === "glass") b.paint("#9fb8bd", { rough: 0.08, metal: 0.3 }).box(0, 0.06, 1.22, wide, 0.9, 0.03, "b")
        else if (rail === "wall") b.paint(s.tint, { rough: 0.85 }).box(0, 0.04, 1.2, wide, 0.85, 0.12, "b")
        else for (let i = 0; i <= wide / 0.42; i++) b.paint("#2e3133", { rough: 0.5, metal: 0.6 }).box(-wide / 2 + i * 0.42, 0.04, 1.22, 0.035, 0.92, 0.035, "bt")
        if (rail !== "wall") b.paint("#54585a", { rough: 0.4, metal: 0.7 }).box(0, 0.96, 1.22, wide, 0.05, 0.07)
      }
  }
  b.move()
}

function gable(b, s, y, r) {
  const [[x0, z1], [x1], , [, z0]] = s.poly, along = x1 - x0 > z1 - z0, rise = Math.min(x1 - x0, z1 - z0) * 0.12
  b.move().paint("#7d8588", { rough: 0.6, metal: 0.3, surface: "metal" })
  const e = 0.4
  if (along) {
    const m = (z0 + z1) / 2
    b.quad([x0 - e, y, z1 + e], [x1 + e, y, z1 + e], [x1 + e, y + rise, m], [x0 - e, y + rise, m]).quad([x1 + e, y, z0 - e], [x0 - e, y, z0 - e], [x0 - e, y + rise, m], [x1 + e, y + rise, m])
    b.paint(s.tint, { rough: 0.7, surface: "metal" }).quad([x1, y, z1], [x1, y, z0], [x1, y + rise, m], [x1, y + rise, m]).quad([x0, y, z0], [x0, y, z1], [x0, y + rise, m], [x0, y + rise, m])
  } else {
    const m = (x0 + x1) / 2
    b.quad([x0 - e, y, z0 - e], [x0 - e, y, z1 + e], [m, y + rise, z1 + e], [m, y + rise, z0 - e]).quad([x1 + e, y, z1 + e], [x1 + e, y, z0 - e], [m, y + rise, z0 - e], [m, y + rise, z1 + e])
    b.paint(s.tint, { rough: 0.7, surface: "metal" }).quad([x0, y, z1], [x1, y, z1], [m, y + rise, z1], [m, y + rise, z1]).quad([x1, y, z0], [x0, y, z0], [m, y + rise, z0], [m, y + rise, z0])
  }
  // Loading doors along the long side.
  b.paint(r.pick(["#c9a227", "#5b6f7a", "#8f3a2c", "#50585c"]), { rough: 0.55, metal: 0.3, surface: "metal" })
  const n = Math.max(1, Math.floor((x1 - x0) / 9))
  for (let i = 0; i < n; i++) b.box(x0 + ((i + 0.5) * (x1 - x0)) / n, 0.16, z1 + 0.04, 4.6, 4.2, 0.1, "b")
  for (let i = 0; i < 4; i++) b.paint("#8f9496", { rough: 0.5, metal: 0.6 }).tube([x0 + r.range(0.15, 0.85) * (x1 - x0), y, (z0 + z1) / 2 + r.range(-4, 4)], [x0 + r.range(0.15, 0.85) * (x1 - x0), y + rise + 1.4, (z0 + z1) / 2], 0.35, 0.35, 8)
}

const middle = (poly) => poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0])
const span = (poly) => [Math.max(...poly.map((p) => p[0])) - Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1])) - Math.min(...poly.map((p) => p[1]))]

function roof(b, s, y, r, tower) {
  if (s.roof === "none") return
  const [x, z] = middle(s.poly), [w, d] = span(s.poly), inside = (k) => [x + r.range(-k, k) * w, z + r.range(-k, k) * d]
  for (let i = 0; i < (tower ? 3 : r.int(2, 5)); i++) { const [a, c] = inside(0.3); cooler(b, a, y, c, r.range(0.8, tower ? 2 : 1.3), r.int(0, 3) * 1.5708) }
  b.move()
  if (s.roof === "hut" || s.roof === "tank" || s.roof === "plain") {
    const [a, c] = inside(0.18)
    b.paint(s.tint, { rough: 0.9, surface: "plaster" }).box(a, y, c, 3.4, 2.7, 4.2).paint("#3b3f42", { rough: 0.6 }).box(a, y, c + 2.12, 1, 2.1, 0.06, "b")
  }
  if (s.roof === "tank") {
    const [a, c] = inside(0.26)
    b.paint("#3a3d3f", { rough: 0.7, metal: 0.5 })
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube([a + u * 1.25, y, c + v * 1.25], [a + u * 1.1, y + 3.4, c + v * 1.1], 0.09, 0.09, 5)
    b.paint("#7a5a40", { rough: 0.9, surface: "wood" }).move(a, y + 3.4, c).lathe([[0.01, 0], [1.75, 0], [1.75, 3.2], [1.85, 3.2], [0.02, 4.5]], 14, false).move()
  }
  if (s.roof === "plant" || (tower && s.roof !== "mast")) b.paint("#767b7d", { rough: 0.6, metal: 0.3, surface: "metal" }).box(x, y, z, w * 0.42, tower ? 5 : 2.6, d * 0.38)
  if (s.roof === "crown") {
    ring(b.paint("#cfd6d8", { rough: 0.3, metal: 0.8 }), s.poly, y, y + 6.5, 0.05, 0.5)
    ring(b.paint("#bfe3ff", { rough: 0.3, glow: 0.24 }), s.poly, y + 5.4, y + 5.9, 0.14)
  }
  if (s.roof === "fins")
    for (const [[ax, az], [bx, bz]] of edges(s.poly)) {
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 3.2)), turn = Math.atan2(-(bz - az), bx - ax)
      for (let i = 0; i < n; i++) b.move(ax + ((i + 0.5) * (bx - ax)) / n, y, az + ((i + 0.5) * (bz - az)) / n, turn).paint("#d7dadb", { rough: 0.4, metal: 0.6 }).box(0, 0, 0, 0.3, 5.5, 1.1, "b")
    }
  b.move()
  if (s.roof === "mast") {
    b.paint("#c9ced1", { rough: 0.4, metal: 0.7 }).tube([x, y, z], [x, y + 9, z], 1.2, 0.8, 10).tube([x, y + 9, z], [x, y + 26, z], 0.35, 0.12, 8)
    b.paint("#ff2a1a", { glow: 0.9 }).tube([x, y + 26, z], [x, y + 26.7, z], 0.32, 0.32, 8)
  } else if (tower) b.paint("#ff2a1a", { glow: 0.9 }).tube([x, y + 5, z], [x, y + 5.6, z], 0.3, 0.3, 8)
}

/** Terraces on a podium: planters and paving around the tower's foot. */
function garden(b, base, y, r) {
  const outer = grow(base.poly, -1.4)
  for (const [[ax, az], [bx, bz]] of edges(outer)) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 7)
    for (let i = 0; i < n; i++) {
      if (r.chance(0.35)) continue
      const t = (i + 0.5) / n
      b.move(ax + (bx - ax) * t, y, az + (bz - az) * t, Math.atan2(-(bz - az), bx - ax)).paint("#8a8780", { rough: 0.9, surface: "concrete" }).box(0, 0, 0, 4.4, 0.6, 1.1).paint("#55702c", { rough: 0.8, surface: "leaves" }).box(0, 0.6, 0, 4.1, 0.8, 0.9, "b")
    }
  }
  b.move()
}
