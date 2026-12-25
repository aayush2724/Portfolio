import Build from "../gfx/build"
import { APRON, SEA } from "./land"
import { dice } from "./plan"

const R = APRON.right, TOP = -0.05
const STACK = ["#9c3b2c", "#2d5b7d", "#3c6b4a", "#b08a34", "#7a3f63", "#6a6f73", "#c26a2a", "#274a5c"]

/** Where the harbour's big things stand, shared with collisions: { x, z, w, d, h }. */
export const cranes = [-330, -180, -30, 110].map((z) => ({ x: R - 9, z }))
export const yard = (() => {
  const r = dice(515), out = []
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 3; col++) {
      if (r.chance(0.12)) continue
      const x = 566 + col * 17, z = -372 + row * 58
      out.push({ x, z, w: 10, d: 25, levels: r.int(1, 4), seed: row * 7 + col })
    }
  return out
})()
/** Every single box in the yard, for drawing. */
export const boxes = yard.flatMap(({ x, z, levels, seed }) => {
  const r = dice(seed + 60), out = []
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 2; b++)
      for (let k = 0, n = Math.max(1, levels - r.int(0, 2)); k < n; k++) out.push({ x: x - 3.75 + a * 2.5, y: TOP + k * 2.62, z: z - 6.2 + b * 12.4, turn: r.chance(0.5) ? 0 : Math.PI, tint: r.pick(STACK) })
  return out
})

/** Ship-to-shore crane: legs straddle the quay, the boom reaches over the water (+x). */
function crane(b, { x, z }) {
  const red = ["#c2402c", { rough: 0.55, metal: 0.25 }]
  b.move(x, TOP, z).paint(...red)
  for (const u of [-9, 6]) for (const v of [-8, 8]) b.box(u, 0.9, v, 1.3, 31, 1.3).paint("#3a3f42", { rough: 0.6, metal: 0.4 }).box(u, 0, v, 1.6, 0.95, 4).paint(...red)
  for (const u of [-9, 6]) b.box(u, 8, 0, 1.1, 1.2, 15).box(u, 30, 0, 1.4, 1.8, 17.4).tube([u, 9, -7.6], [u, 29.6, 7.6], 0.3, 0.3, 6, false)
  for (const v of [-8, 8]) b.box(-1.5, 30.2, v, 16, 1.4, 1.1).tube([-9, 9, v], [6, 30, v], 0.32, 0.32, 6, false)
  for (const v of [-2.1, 2.1]) {
    b.box(9, 32, v, 78, 1.5, 0.8) // boom
    for (let k = 0; k < 13; k++) b.tube([-28 + k * 6, 32, v], [-25 + k * 6, 33.5, v], 0.12, 0.12, 4, false)
  }
  b.tube([4, 33, -3], [2, 50, 0], 0.45, 0.35, 6).tube([4, 33, 3], [2, 50, 0], 0.45, 0.35, 6).tube([-9, 33, 0], [2, 50, 0], 0.4, 0.3, 6)
  b.paint("#2d3033", { rough: 0.5, metal: 0.6 }).tube([2, 50, 0], [26, 33.5, 0], 0.13, 0.13, 5, false).tube([2, 50, 0], [46, 33.5, 0], 0.13, 0.13, 5, false).tube([2, 50, 0], [-27, 33.5, 0], 0.13, 0.13, 5, false)
  b.paint("#e9e6de", { rough: 0.6 }).box(-20, 33.4, 0, 11, 4.4, 5.4).paint("#d8dde0", { rough: 0.4 }).box(14, 28.8, 0, 2.4, 2.4, 2.4).paint("#1d2a33", { rough: 0.1, metal: 0.4 }).box(15.25, 29.2, 0, 0.1, 1.5, 2.1)
  b.paint("#2d3033", { rough: 0.5, metal: 0.6 }).tube([18, 32, 0], [18, 14, 0], 0.07, 0.07, 4, false).paint("#d2a32a", { rough: 0.6 }).box(18, 13.4, 0, 2.6, 0.7, 7)
  b.paint("#ff2a1a", { glow: 0.95 }).box(2, 50.2, 0, 0.8, 0.8, 0.8).box(47.6, 33.6, 0, 0.6, 0.6, 0.6).paint("#fff0cf", { glow: 0.42 })
  for (const u of [-6, 3, 20, 34]) b.box(u, 31.7, 0, 1.4, 0.2, 0.8)
  b.move()
}

function ship(b, x, z) {
  // Hull sections from stern to bow: [z, half width at deck, half width at the water, deck height].
  const S = [[-78, 9, 6, 11], [-70, 12.4, 9, 11], [-40, 13, 11.6, 10.4], [30, 13, 11.8, 10.4], [54, 11.4, 8, 11.2], [68, 7, 3, 12.6], [79, 0.5, 0.2, 14.4]]
  b.move(x, SEA, z)
  for (let i = 0; i < S.length - 1; i++) {
    const [z0, a, w, h] = S[i], [z1, c, v, g] = S[i + 1]
    for (const s of [1, -1]) {
      const face = (p, q, r, t) => (s > 0 ? b.quad(p, t, r, q) : b.quad(p, q, r, t))
      b.paint("#1f3a52", { rough: 0.5, metal: 0.1 })
      face([s * (w * 0.4 + a * 0.6), 2.2, z0], [s * a, h, z0], [s * c, g, z1], [s * (v * 0.4 + c * 0.6), 2.2, z1])
      b.paint("#7d2b23", { rough: 0.6 })
      face([s * w, -1.5, z0], [s * (w * 0.4 + a * 0.6), 2.2, z0], [s * (v * 0.4 + c * 0.6), 2.2, z1], [s * v, -1.5, z1])
    }
    b.paint("#7a4038", { rough: 0.8 }).quad([-a, h - 1, z0], [-c, g - 1, z1], [c, g - 1, z1], [a, h - 1, z0])
  }
  b.paint("#1f3a52", { rough: 0.5 }).quad([-9, 11, -78], [9, 11, -78], [7, 2, -78], [-7, 2, -78])
  b.paint("#eceae4", { rough: 0.55 }).box(0, 10, -58, 20, 17, 11).box(0, 27, -58, 25, 3.4, 8).paint("#16232c", { rough: 0.08, metal: 0.4 }).box(0, 28, -53.95, 23, 1.6, 0.1)
  for (let k = 0; k < 5; k++) b.box(0, 12.4 + k * 3, -52.45, 17, 1, 0.1)
  b.paint("#b8452f", { rough: 0.6 }).box(0, 27, -65, 5, 8, 5).paint("#eceae4", { rough: 0.5 }).tube([0, 30, -56], [0, 40, -56], 0.3, 0.15, 6)
  b.paint("#fff0cf", { glow: 0.4 }).box(-9.8, 26.6, -52, 0.5, 0.3, 0.5).box(9.8, 26.6, -52, 0.5, 0.3, 0.5).box(0, 40, -56, 0.4, 0.4, 0.4)
  b.move()
}
export const SHIP = { x: R + 20, z: -110 }
/** Containers on the ship's deck. */
export const cargo = (() => {
  const r = dice(88), out = []
  for (let bay = 0; bay < 7; bay++) for (let a = 0; a < 9; a++) for (let k = 0, n = r.int(2, 5); k < n; k++) out.push({ x: SHIP.x - 10.1 + a * 2.52, y: SEA + 9.5 + k * 2.62, z: SHIP.z - 40 + bay * 13, turn: 0, tint: r.pick(STACK) })
  return out
})()

export function harbour() {
  const b = new Build()
  // The quay wall, its coping and rubber fenders.
  b.paint("#8b8880", { rough: 0.92, surface: "concrete" }).quad([R + 0.5, -7, -10 + 209], [R + 0.5, -7, -424], [R + 0.5, TOP + 0.02, -424], [R + 0.5, TOP + 0.02, 199]).quad([560, -7, 199.6], [R + 0.5, -7, 199.6], [R + 0.5, TOP + 0.02, 199.6], [560, TOP + 0.02, 199.6])
  b.paint("#a5a297", { rough: 0.9, surface: "concrete" }).box(R - 0.4, TOP, -112, 1.8, 0.28, 624).box(600, TOP, 198.8, 80, 0.28, 1.8)
  b.paint("#16181a", { rough: 0.9 })
  for (let z = -410; z < 196; z += 12) b.box(R + 0.75, -2.4, z, 0.6, 2.1, 1.2)
  b.paint("#c9a227", { rough: 0.6 })
  for (let z = -404; z < 196; z += 24) b.move(R - 1.6, TOP, z).lathe([[0.3, 0], [0.24, 0.35], [0.36, 0.42], [0.36, 0.56], [0.02, 0.6]], 10).move()
  b.paint("#54585a", { rough: 0.5, metal: 0.7 })
  for (const x of [R - 18, R - 3]) b.box(x, TOP, -110, 0.16, 0.1, 560)
  cranes.forEach((c) => crane(b, c))
  ship(b, SHIP.x, SHIP.z)
  return b.geometry()
}
