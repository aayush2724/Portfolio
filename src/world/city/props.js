import Build from "../gfx/build"
import { PICTURE } from "./posters"

// Street furniture. Everything stands at the origin and faces +z, which is turned towards the road when placed.
// The tall things that are seen from afar have a second, plainer shape for that.

const STEEL = ["#3b4145", { rough: 0.5, metal: 0.6 }], DARK = ["#202325", { rough: 0.55, metal: 0.4 }], GALV = ["#8f9699", { rough: 0.45, metal: 0.7 }]

const farArm = (b, side) => b.tube([0, 8.1, 0], [0, 8.95, side * 2.1], 0.055, 0.05, 3, false).paint("#ffd9a0", { glow: 0.42 }).box(0, 8.87, side * 2.35, 0.24, 0.1, 0.7).paint(...STEEL)
const arm = (b, side) => {
  b.tube([0, 8.1, 0], [0, 8.75, side * 0.7], 0.055, 0.05, 6).tube([0, 8.75, side * 0.7], [0, 8.95, side * 2.1], 0.05, 0.045, 6)
  b.paint("#4a5054", { rough: 0.5, metal: 0.5 }).box(0, 8.9, side * 2.35, 0.26, 0.1, 0.72)
  b.paint("#ffd9a0", { glow: 0.42 }).box(0, 8.87, side * 2.38, 0.19, 0.035, 0.5, "t")
  b.paint(...STEEL)
}
export const lamp = (far) => {
  if (far) return farArm(new Build().paint(...STEEL).tube([0, 0, 0], [0, 8.2, 0], 0.1, 0.055, 4, false), 1).geometry()
  const b = new Build().paint(...STEEL).tube([0, 0, 0], [0, 0.9, 0], 0.13, 0.11, 8).tube([0, 0.9, 0], [0, 8.2, 0], 0.085, 0.055, 7)
  arm(b, 1)
  return b.geometry()
}
export const lampTwin = (far) => {
  if (far) return farArm(farArm(new Build().paint(...STEEL).tube([0, 0, 0], [0, 8.2, 0], 0.11, 0.06, 4, false), 1), -1).geometry()
  const b = new Build().paint(...STEEL).tube([0, 0, 0], [0, 1, 0], 0.15, 0.12, 8).tube([0, 1, 0], [0, 8.2, 0], 0.09, 0.06, 7)
  arm(b, 1)
  arm(b, -1)
  return b.geometry()
}
/** A short round lamp for parks and the promenade. */
export const globe = () => new Build().paint(...DARK).tube([0, 0, 0], [0, 0.5, 0], 0.11, 0.07, 8).tube([0, 0.5, 0], [0, 3.3, 0], 0.05, 0.04, 7).lathe([[0.02, 3.28], [0.17, 3.34], [0.05, 3.42]], 10)
  .paint("#ffe2b8", { glow: 0.4 }).move(0, 3.62, 0).lathe([[0.01, -0.22], [0.15, -0.17], [0.22, 0], [0.15, 0.17], [0.01, 0.22]], 12).move().geometry()

/** Traffic lights: `lens` marks which lamp is which, so the shader can switch them. */
const lens = (b, id) => { b.look[7] = id; return b }
const LIGHTS = ["#ff2418", "#ffae1a", "#1fff7a"]
const head = (b, x, y, z) => {
  b.paint("#15171a", { rough: 0.6 }).box(x, y, z, 0.34, 1.02, 0.2)
  LIGHTS.forEach((c, i) => {
    lens(b.paint(c, { rough: 0.3 }), i + 1).tube([x, y + 0.84 - i * 0.32, z + 0.1], [x, y + 0.84 - i * 0.32, z + 0.115], 0.115, 0.115, 12)
    b.paint("#15171a", { rough: 0.6 }).box(x, y + 0.95 - i * 0.32, z + 0.2, 0.28, 0.025, 0.2)
  })
}
const farHead = (b, x, y, z) => {
  b.paint("#15171a", { rough: 0.6 }).box(x, y, z, 0.34, 1.02, 0.2)
  LIGHTS.forEach((c, i) => { const h = y + 0.84 - i * 0.32, f = z + 0.115; lens(b.paint(c, { rough: 0.3 }), i + 1).quad([x - 0.1, h - 0.1, f], [x + 0.1, h - 0.1, f], [x + 0.1, h + 0.1, f], [x - 0.1, h + 0.1, f]) })
}
export const signal = (far) => {
  if (far) {
    const b = new Build().paint(...STEEL).tube([0, 0, 0], [0, 6.4, 0], 0.12, 0.09, 4, false).tube([0, 5.95, 0], [-7.2, 6.35, 0], 0.075, 0.045, 3, false)
    farHead(b, -3.6, 5.45, 0.12)
    farHead(b, -7, 5.6, 0.12)
    farHead(b, 0, 2.7, 0.2)
    return lens(b.paint("#1c5a3a", { rough: 0.5 }), PICTURE.street).box(-1.9, 6.12, 0.06, 1.9, 0.42, 0.04).geometry()
  }
  const b = new Build().paint(...STEEL).tube([0, 0, 0], [0, 6.4, 0], 0.12, 0.09, 8).tube([0, 5.95, 0], [-7.2, 6.35, 0], 0.075, 0.045, 7)
  head(b, -3.6, 5.45, 0.12)
  head(b, -7, 5.6, 0.12)
  head(b, 0, 2.7, 0.2)
  lens(b.paint("#1c5a3a", { rough: 0.5 }), PICTURE.street).box(-1.9, 6.12, 0.06, 1.9, 0.42, 0.04)
  return b.geometry()
}
export const hydrant = () => new Build().paint("#b32018", { rough: 0.45 }).lathe([[0.2, 0], [0.2, 0.06], [0.13, 0.08], [0.13, 0.52], [0.17, 0.54], [0.17, 0.6], [0.12, 0.72], [0.04, 0.78], [0.01, 0.84]], 12).tube([-0.24, 0.42, 0], [0.24, 0.42, 0], 0.06, 0.06, 8).tube([0, 0.4, 0], [0, 0.4, 0.22], 0.075, 0.075, 8).geometry()
export const bin = () => new Build().paint("#24352c", { rough: 0.5, metal: 0.3 }).lathe([[0.2, 0], [0.27, 0.06], [0.29, 0.82], [0.31, 0.84]], 14).paint(...DARK).lathe([[0.31, 0.84], [0.3, 0.9], [0.16, 1.0], [0.13, 0.96]], 14).geometry()
export const bench = () => {
  const b = new Build().paint(...DARK)
  for (const x of [-0.75, 0.75]) b.box(x, 0, 0, 0.06, 0.44, 0.44).box(x, 0.44, -0.2, 0.06, 0.45, 0.06)
  b.paint("#8a5f3b", { rough: 0.75, surface: "wood" })
  for (let i = 0; i < 4; i++) b.box(0, 0.44, -0.12 + i * 0.12, 1.8, 0.035, 0.1)
  for (let i = 0; i < 3; i++) b.box(0, 0.56 + i * 0.13, -0.23, 1.8, 0.1, 0.03)
  return b.geometry()
}
export const meter = () => new Build().paint(...GALV).tube([0, 0, 0], [0, 1.1, 0], 0.03, 0.03, 6).paint("#3c4a55", { rough: 0.4, metal: 0.4 }).box(0, 1.08, 0, 0.17, 0.32, 0.12).paint("#9fd3a8", { rough: 0.2, glow: 0.05 }).box(0, 1.25, 0.062, 0.1, 0.08, 0.005, "b").geometry()
export const post = () => new Build().paint("#1f4f86", { rough: 0.45, metal: 0.2 }).box(0, 0.22, 0, 0.56, 0.86, 0.5).move(0, 1.08, 0).tube([-0.28, 0, 0], [0.28, 0, 0], 0.25, 0.25, 14).move().paint(...DARK).box(-0.2, 0, 0, 0.07, 0.22, 0.4).box(0.2, 0, 0, 0.07, 0.22, 0.4).paint("#dfe5ea", { rough: 0.5 }).box(0, 0.95, 0.255, 0.38, 0.05, 0.01).geometry()
export const shelter = () => {
  const b = new Build().paint(...DARK)
  for (const x of [-1.9, 1.9]) b.box(x, 0, -0.65, 0.08, 2.5, 0.08).box(x, 0, 0.55, 0.08, 2.5, 0.08)
  b.box(0, 2.5, -0.05, 4.1, 0.1, 1.6)
  // Clear panes: only their rails and the white dots that stop people walking into them can be seen.
  for (const y of [0.25, 2.3]) b.box(0, y, -0.65, 3.8, 0.05, 0.05).box(-1.9, y, -0.05, 0.05, 0.05, 1.2)
  for (const x of [-0.63, 0.63]) b.box(x, 0.25, -0.65, 0.04, 2.1, 0.04)
  b.paint("#dfe6e8", { rough: 0.4 })
  for (let i = 0; i < 30; i++) b.box(-1.78 + i * 0.122, 1.3 + (i % 2) * 0.07, -0.65, 0.05, 0.05, 0.01)
  b.paint("#8a5f3b", { rough: 0.7, surface: "wood" }).box(-0.4, 0.45, -0.4, 2.4, 0.06, 0.36).paint(...DARK).box(1.9, 0.29, -0.05, 0.12, 1.97, 1.27)
  lens(b.paint("#7f93a8", { rough: 0.2 }), PICTURE.shelter).box(1.9, 0.35, -0.05, 0.14, 1.85, 1.15).paint("#fff4dc", { glow: 0.3 }).box(0, 2.46, -0.05, 2.6, 0.03, 0.1, "t")
  return b.geometry()
}
export const bollard = () => new Build().paint(...DARK).lathe([[0.08, 0], [0.08, 0.82], [0.1, 0.84], [0.1, 0.9], [0.05, 0.96], [0.01, 0.97]], 10).geometry()
export const planter = () => new Build().paint("#8d8a83", { rough: 0.9, surface: "concrete" }).box(0, 0, 0, 1.5, 0.55, 0.6).paint("#5d7a2e", { rough: 0.75, surface: "leaves" }).move(0, 0.55, 0).lathe([[0.02, -0.02], [0.5, 0], [0.42, 0.3], [0.2, 0.48], [0.01, 0.52]], 9).move().geometry()
export const table = () => {
  const b = new Build().paint(...DARK).tube([0, 0, 0], [0, 0.72, 0], 0.03, 0.03, 6).lathe([[0.02, 0], [0.24, 0.01], [0.24, 0.03], [0.02, 0.04]], 12).paint("#d9d4c8", { rough: 0.35 }).lathe([[0.36, 0.72], [0.37, 0.75], [0.01, 0.75]], 16)
  // A saucer, porcelain cup and coffee surface, shared by every terrace table.
  b.move(0.19, 0.75, -0.08).paint("#fff3dc", { rough: 0.25 })
    .lathe([[0.005, 0], [0.1, 0.012], [0.035, 0.014], [0.05, 0.107], [0.044, 0.107], [0.043, 0.094]], 10)
    .paint("#422112", { rough: 0.18 }).lathe([[0.043, 0.094], [0, 0.094]], 10)
  for (const a of [0.4, 2.2, 4.1]) {
    b.move(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, -a + Math.PI / 2).paint("#b9874e", { rough: 0.6 }).box(0, 0.43, 0, 0.42, 0.04, 0.42).box(0, 0.47, 0.2, 0.42, 0.45, 0.03).paint(...DARK)
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) b.box(x, 0, z, 0.025, 0.43, 0.025, "bt")
  }
  b.move().paint("#e9e4d8", { rough: 0.8 }).tube([0, 0.7, 0], [0, 2.5, 0], 0.025, 0.02, 6).paint("#c23b2e", { rough: 0.85 })
  b.lathe([[1.35, 2.08], [0.7, 2.36], [0.01, 2.55]], 8, false)
  return b.geometry()
}
export const kiosk = () => lens(new Build().paint(...DARK).box(0, 0, 0, 1.25, 0.3, 0.24).box(0, 0.3, 0, 1.3, 2.2, 0.18).paint("#7f93a8", { rough: 0.2 }), PICTURE.stand).box(0, 0.5, 0, 1.1, 1.8, 0.2, "bt").geometry()
export const cabinet = () => new Build().paint("#5c6b60", { rough: 0.6, metal: 0.2 }).box(0, 0, 0, 0.95, 1.25, 0.45).paint("#46534a", { rough: 0.6 }).box(0, 0.1, 0.23, 0.42, 1, 0.01).box(-0.02, 1.25, 0, 1.02, 0.05, 0.52).geometry()
export const cone = () => new Build().paint("#e8501c", { rough: 0.6 }).box(0, 0, 0, 0.4, 0.04, 0.4).lathe([[0.15, 0.04], [0.105, 0.3]], 12).lathe([[0.066, 0.52], [0.03, 0.72], [0.01, 0.73]], 12).paint("#f3f3ee", { rough: 0.4 }).lathe([[0.105, 0.3], [0.066, 0.52]], 12).geometry()
export const barrier = () => {
  const b = new Build().paint("#f0efe9", { rough: 0.5 })
  for (const x of [-0.8, 0.8]) b.box(x, 0, 0, 0.06, 1.1, 0.06).box(x, 0, 0, 0.06, 0.06, 0.6)
  for (let i = 0; i < 6; i++) b.paint(i % 2 ? "#f0efe9" : "#d8431f", { rough: 0.45 }).box(-0.83 + i * 0.333, 0.72, 0.04, 0.333, 0.26, 0.03).box(-0.83 + i * 0.333, 0.3, 0.04, 0.333, 0.2, 0.03)
  return b.paint("#ffb020", { glow: 0.7 }).lathe([[0.01, 1.1], [0.08, 1.12], [0.08, 1.24], [0.01, 1.28]], 10).geometry()
}
/** A shipping container. The tint is multiplied per copy. */
export const container = () => {
  const b = new Build().paint("#ffffff", { rough: 0.6, metal: 0.2, surface: "metal" }).box(0, 0.05, 0, 2.44, 2.5, 12.1)
  b.paint("#d0d0d0", { rough: 0.6 })
  for (const x of [-1.2, 1.2]) for (const z of [-6, 6]) b.box(x, 0, z, 0.16, 2.62, 0.16)
  for (const x of [-0.7, -0.25, 0.25, 0.7]) b.tube([x, 0.2, 6.1], [x, 2.45, 6.1], 0.025, 0.025, 5)
  return b.geometry()
}
/** Wooden pole with cross-arms and a transformer, for the older streets. */
export const pole = () => new Build().paint("#5b4a3a", { rough: 0.95, surface: "wood" }).tube([0, 0, 0], [0, 10.5, 0], 0.16, 0.11, 8).box(0, 9.4, 0, 2.6, 0.13, 0.12).box(0, 8.5, 0, 2, 0.12, 0.12).paint("#7f8a8d", { rough: 0.5, metal: 0.5 }).tube([0.34, 7, 0], [0.34, 8.1, 0], 0.26, 0.26, 10)
  .paint("#3d2a20", { rough: 0.3 }).box(-1.2, 9.53, 0, 0.08, 0.16, 0.08).box(-0.5, 9.53, 0, 0.08, 0.16, 0.08).box(0.5, 9.53, 0, 0.08, 0.16, 0.08).box(1.2, 9.53, 0, 0.08, 0.16, 0.08).geometry()
/** Beach parasol with two loungers. The cloth takes the colour given to each copy. */
export const parasol = () => {
  const b = new Build().paint("#e9e6de", { rough: 0.6 }).tube([0, 0, 0], [0.25, 2.5, 0], 0.03, 0.025, 6)
  for (let k = 0; k < 8; k++) {
    const p = (i, r, y) => { const a = (i / 8) * Math.PI * 2; return [0.25 + Math.cos(a) * r, y, Math.sin(a) * r] }
    b.paint(k % 2 ? "#f4f0e6" : "#ffffff", { rough: 0.85 })
    b.look[7] = k % 2 ? 0 : 1
    b.quad(p(k + 1, 1.35, 2.15), p(k, 1.35, 2.15), [0.25, 2.62, 0], [0.25, 2.62, 0]).quad(p(k, 1.35, 2.14), p(k + 1, 1.35, 2.14), [0.25, 2.6, 0], [0.25, 2.6, 0])
  }
  b.look[7] = 0
  for (const s of [-1, 1]) {
    b.paint("#f1ece0", { rough: 0.8 }).box(s * 0.95, 0.28, 0.3, 0.66, 0.07, 1.35).quad([s * 0.95 - 0.33, 0.35, -0.37], [s * 0.95 + 0.33, 0.35, -0.37], [s * 0.95 + 0.33, 0.85, -0.95], [s * 0.95 - 0.33, 0.85, -0.95])
    b.paint("#b98a5a", { rough: 0.7 })
    for (const [u, v] of [[-0.28, -0.3], [0.28, -0.3], [-0.28, 0.85], [0.28, 0.85]]) b.box(s * 0.95 + u, 0, v, 0.05, 0.28, 0.05, "bt")
  }
  return b.geometry()
}
/** Lifeguard hut on stilts, looking out to sea (+z). */
export const hut = () => {
  const b = new Build().paint("#e8e2d4", { rough: 0.8, surface: "wood" })
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) b.tube([x * 1.15, 0, z * 1.15], [x, 2.2, z], 0.11, 0.1, 6, false)
  b.box(0, 2.2, 0.4, 4.4, 0.16, 5).paint("#4db6c6", { rough: 0.7 }).box(0, 2.36, -0.4, 3, 2.3, 2.7, "b").paint("#1d2b33", { rough: 0.1, metal: 0.3 }).box(0, 3.3, 0.96, 2.4, 1, 0.04)
  b.paint("#e8604a", { rough: 0.75 }).quad([-2, 4.55, 1.5], [2, 4.55, 1.5], [2, 5.4, -0.4], [-2, 5.4, -0.4]).quad([2, 4.55, -2.2], [-2, 4.55, -2.2], [-2, 5.4, -0.4], [2, 5.4, -0.4])
  b.paint("#f2f0ea", { rough: 0.6 })
  for (const s of [-1, 1]) b.tube([s * 2.1, 2.36, 2.8], [s * 2.1, 3.3, 2.8], 0.05, 0.05, 5).tube([s * 2.1, 3.3, 2.8], [s * 2.1, 3.3, -1.6], 0.04, 0.04, 5)
  b.tube([-2.1, 3.3, 2.8], [2.1, 3.3, 2.8], 0.04, 0.04, 5).paint("#c9b48f", { rough: 0.8, surface: "wood" })
  for (let k = 0; k < 7; k++) b.box(0, 0.25 + k * 0.32, -2.1 - (6 - k) * 0.34, 1.3, 0.07, 0.3)
  return b.geometry()
}
