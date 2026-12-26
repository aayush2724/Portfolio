import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, PlaneGeometry, Shape, ShapeGeometry } from "three"
import Build, { built } from "../gfx/build"
import { material } from "../gfx/shared"
import { SURFACE } from "../gfx/surfaces"
import { caseStudies } from "../../data/caseStudies"
import Boards, { FONT, poster } from "./boards"
import { raise } from "./buildings"
import { LOOKOUT, SEA, land } from "./land"
import { CAFE, LAKE, LIGHT, MARINA, PIER, SITES as S, TWIST, hoardings, masses } from "./places"
import { KERB, dice } from "./plan"

const G0 = KERB // the pavement everything stands on
const STONE = ["#cfc6b2", { rough: 0.8, surface: "stone" }], PALE = ["#e4ddcc", { rough: 0.8, surface: "plaster" }], IRON = ["#24282a", { rough: 0.5, metal: 0.5 }], GOLD = ["#d9a62e", { rough: 0.25, metal: 1 }], WARM = ["#ffd9a0", { glow: 0.3 }], GLASS = ["#93b3bd", { rough: 0.05, metal: 0.45 }], COPPER = ["#5b9a86", { rough: 0.6, metal: 0.2 }], LAMP = ["#fff0d2", { glow: 0.42 }]
const arc = (r, from, to, n, cx = 0, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] })

const b0 = new Matrix4()
/** Turns a spun shape so that it faces forward, like a clock on a wall. */
const FACE = (x, y, z) => new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z)

function clockTower(b, boards) {
  const { x, z } = S.Journey, tz = z - 14
  b.move(x, G0, tz).paint(...STONE).box(0, 0, 0, 13.4, 1.3, 13.4).box(0, 1.3, 0, 11.8, 7.5, 11.8).box(0, 8.8, 0, 12.6, 0.7, 12.6)
  for (const t of [0, 1, 2, 3]) {
    b.move(x, G0, tz, (t * Math.PI) / 2).paint(...IRON).box(0, 1.3, 5.92, 2.8, 4.2, 0.1, "b").paint(...WARM).box(0, 1.5, 5.98, 2, 3.6, 0.06).paint(...STONE)
    // Slit windows climb the shaft; the clock and the bells sit above them.
    for (let k = 0; k < 6; k++) b.paint("#ffcf87", { glow: 0.2 }).box(0, 13 + k * 5.2, 4.52, 0.9, 2.6, 0.1).paint(...STONE).box(0, 12.6 + k * 5.2, 4.56, 1.7, 0.35, 0.3)
    for (const s of [-1, 1]) b.box(s * 4.1, 9.5, 4.1, 1.5, 35, 1.5)
    b.paint("#fff6df", { rough: 0.4, glow: 0.24 }).at(b.matrix.clone().multiply(FACE(0, 50.2, 5.42))).lathe([[3.75, 0], [0.01, 0.06]], 40)
    b.paint(...GOLD).lathe([[3.7, 0], [3.75, 0.16], [4.1, 0.16], [4.15, -0.1]], 40)
    b.paint("#1a1c1e", { rough: 0.5 })
    b.move(x, G0, tz, (t * Math.PI) / 2)
    for (let h = 0; h < 12; h++) { const a = (h / 12) * Math.PI * 2, r = 3.15; b.box(Math.sin(a) * r, 50.2 + Math.cos(a) * r - (h % 3 ? 0.18 : 0.32), 5.5, h % 3 ? 0.14 : 0.24, h % 3 ? 0.36 : 0.64, 0.05) }
    b.paint(...STONE)
    for (const s of [-1, 1]) b.box(s * 4.2, 56.6, 4.2, 1.5, 7.6, 1.5)
  }
  b.move(x, G0, tz).paint("#9b5a43", { rough: 0.9, surface: "brick" }).box(0, 9.5, 0, 9, 35, 9)
  b.paint(...STONE).box(0, 44.5, 0, 11.4, 0.9, 11.4).box(0, 45.4, 0, 10.7, 9.8, 10.7).box(0, 55.2, 0, 12, 0.8, 12).box(0, 56, 0, 10.6, 0.6, 10.6).box(0, 64.2, 0, 11.8, 1.1, 11.8)
  b.paint(...GOLD).move(x, G0 + 58.4, tz).lathe([[1.7, 0], [1.45, 0.4], [1.05, 1.6], [0.8, 2.6], [0.05, 3]], 18).paint(...WARM).lathe([[0.02, 3.4], [0.5, 3.6], [0.02, 3.9]], 8)
  b.move(x, G0 + 65.3, tz, Math.PI / 4).paint(...COPPER).lathe([[8.1, 0], [5.4, 3.2], [2.2, 8.4], [0.4, 13], [0.05, 17]], 4, false).paint(...GOLD).move(x, G0 + 82, tz).lathe([[0.02, -0.7], [0.7, 0], [0.02, 0.7]], 10)
  // The fountain in the square.
  b.move(x, G0, z + 15).paint(...STONE).lathe([[7.3, 0], [7.3, 0.55], [7.5, 0.6], [7.5, 0.8], [6.7, 0.8], [6.6, 0.2], [0.02, 0.2]], 32).lathe([[1.4, 0.2], [0.7, 0.8], [0.6, 1.8], [2.9, 2.3], [3, 2.5], [2.7, 2.5], [0.5, 2.2], [0.4, 3.2], [1.4, 3.5], [1.45, 3.65], [0.02, 3.6]], 24).move()
  boards.hang(boards.text("CLOCK TOWER", { font: FONT.serif, back: "#1c2a24", color: "#f3d48a", w: 512, h: 72 }), { x, y: G0 + 7.4, z: tz + 5.96, w: 7.6, h: 1.05, glow: 0.6 })
}

function museum(b, boards) {
  const { x, z } = S.Awards, face = z + 1
  b.move(x, G0, face)
  for (let k = 0; k < 8; k++) b.paint(...STONE).box(0, k * 0.3, 5.4 - k * 0.62, 38, 0.3, 10.8 - k * 1.24, "b")
  b.box(0, 0, 0.2, 40, 2.4, 0.4).box(0, 2.4, 3, 40, 0.02, 7)
  for (const s of [-1, 1]) b.box(s * 20.4, 0, 5, 2.4, 3.4, 11).paint(...IRON).move(x + s * 20.4, G0 + 3.4, face + 9).lathe([[0.4, 0], [0.12, 0.3], [0.09, 2], [0.3, 2.2]], 10).paint(...LAMP).lathe([[0.02, 2.2], [0.42, 2.6], [0.02, 3.05]], 12).move(x, G0, face).paint(...STONE)
  for (let k = 0; k < 8; k++) {
    b.move(x - 17.8 + k * 5.086, G0 + 2.4, face + 4.6).box(0, 0, 0, 2.3, 0.35, 2.3)
    b.sheet((u, v) => { const a = -u * Math.PI * 2, t = v * 11.2, r = (0.95 - v * 0.17) * (1 - 0.035 * (0.5 + 0.5 * Math.cos(a * 16))); return [Math.cos(a) * r, 0.35 + t, Math.sin(a) * r] }, 64, 1)
    b.lathe([[0.8, 11.55], [1.1, 11.9], [1.25, 12]], 16).box(0, 12, 0, 2.5, 0.4, 2.5)
  }
  b.move(x, G0 + 14.8, face + 2.4).box(0, 0, 0, 40.6, 2.4, 7.4).box(0, 2.4, 0, 42, 0.5, 8.6)
  b.move(x, G0 + 17.7, face + 2.4).slab([[-20.6, 0], [20.6, 0], [0, 6]], 7).paint("#b9ad94", { rough: 0.85, surface: "stone" })
  for (const s of [-1, 1]) b.quad([0, 6.6, 4.4], [s * 21.4, 0.1, 4.4], [s * 21.4, 0.1, -4.4], [0, 6.6, -4.4]).quad([0, 6.6, -4.4], [s * 21.4, 0.1, -4.4], [s * 21.4, 0.1, 4.4], [0, 6.6, 4.4])
  b.paint(...GOLD).move(x, G0 + 19.4, face + 6).lathe([[0.02, 0], [1.3, 0.2], [1.5, 1.2], [0.9, 2], [0.02, 2.1]], 5, false)
  b.move(x, G0, face).paint("#3a2a1c", { rough: 0.6 }).box(0, 2.4, 0.12, 5, 8, 0.2, "b").paint(...WARM).box(-1.2, 2.6, 0.24, 2, 7.2, 0.05).box(1.2, 2.6, 0.24, 2, 7.2, 0.05)
  for (const s of [-1, 1]) for (const k of [1, 2]) b.paint("#8f1d24", { rough: 0.85 }).box(s * (3.4 + k * 5.09), 5, 0.3, 2.6, 7.6, 0.06)
  // Drum, ribbed dome and lantern.
  b.move(x, G0 + 19, z - 14).paint(...STONE).lathe([[11, 0], [11, 1], [10, 1.2], [10, 6], [10.8, 6.2], [10.8, 7]], 32).paint("#ffd9a0", { glow: 0.22 })
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.move(x + Math.cos(a) * 9.96, G0 + 21, z - 14 + Math.sin(a) * 9.96, -a + Math.PI / 2).box(0, 0, 0, 1.6, 3.2, 0.16) }
  b.move(x, G0 + 26, z - 14).paint(...COPPER).sheet((u, v) => { const a = -u * Math.PI * 2, t = v * 1.5, r = 10.2 * Math.cos(t) * (1 + 0.012 * Math.cos(a * 20)); return [Math.cos(a) * r, 10.4 * Math.sin(t), Math.sin(a) * r] }, 80, 12)
  b.paint(...PALE).lathe([[1.6, 10.2], [1.6, 12.6], [1.9, 12.8], [0.2, 14.4], [0.05, 17]], 14)
  // The trophy out front.
  b.move(x, G0, z + 24).paint("#2f3336", { rough: 0.3, surface: "granite" }).box(0, 0, 0, 4.2, 0.5, 4.2).box(0, 0.5, 0, 2.9, 2, 2.9).paint(...GOLD).move(x, G0 + 2.5, z + 24).lathe([[1.1, 0], [1, 0.25], [0.35, 0.6], [0.28, 1.4], [0.5, 1.7], [1.2, 2.4], [1.6, 3.6], [1.75, 4.8], [1.62, 4.8], [1.3, 3.2], [0.02, 2.5]], 32)
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const p = (t) => [s * (1.5 + Math.sin(t * Math.PI) * 1.05), 2.7 + t * 1.8, 0]; b.tube(p(k / 8), p((k + 1) / 8), 0.13, 0.13, 7, false) }
  b.move()
  boards.hang(boards.text("CITY MUSEUM", { font: FONT.serif, back: "#cfc6b2", color: "#4a4335", w: 768, h: 72 }), { x, y: G0 + 16, z: face + 6.14, w: 24, h: 1.7, glow: 0.2 })
}

function radio(b, boards) {
  const { x, z } = S.Now, mx = x - 24, mz = z - 10, y0 = 16.6 + G0
  for (let k = 0; k < 9; k++) {
    const h = 5.2, y = y0 + k * h, r = 3.1 * (1 - k * 0.095), q = 3.1 * (1 - (k + 1) * 0.095)
    b.move(mx, y, mz).paint(k % 2 ? "#eeeae2" : "#c8321f", { rough: 0.5, metal: 0.3 })
    const at = (i, rr, yy) => [Math.cos(i * 1.5708 + 0.785) * rr, yy, Math.sin(i * 1.5708 + 0.785) * rr]
    for (let i = 0; i < 4; i++) b.tube(at(i, r, 0), at(i, q, h), 0.17, 0.15, 6, false).tube(at(i, r, 0), at(i + 1, q, h), 0.08, 0.08, 4, false).tube(at(i + 1, r, 0), at(i, q, h), 0.08, 0.08, 4, false).tube(at(i, r, 0), at(i + 1, r, 0), 0.1, 0.1, 4, false)
  }
  b.move(mx, y0 + 46.8, mz).paint("#eeeae2", { rough: 0.5 }).tube([0, 0, 0], [0, 12, 0], 0.22, 0.08, 7).paint("#ff2a1a", { glow: 0.98 }).tube([0, 12, 0], [0, 12.8, 0], 0.4, 0.4, 8).box(0, -0.2, 0, 1, 0.6, 1)
  for (const [dx, dz, r, t, up] of [[6, -6, 2.6, 0.4, 0.7], [14, 4, 1.8, 2.3, 0.5], [-1, 8, 1.5, -0.7, 0.6]]) {
    b.move(x + dx, y0, z - 8 + dz).paint(...IRON).tube([0, 0, 0], [0, r * 0.9, 0], 0.18, 0.14, 7)
    const m = b0.clone().makeRotationY(t).multiply(b0.clone().makeRotationX(Math.PI / 2 - up)).setPosition(x + dx, y0 + r * 1.1, z - 8 + dz)
    b.at(m).paint("#e9e9e4", { rough: 0.45 }).lathe([[0.05, 0], [r * 0.5, r * 0.07], [r, r * 0.3], [r + 0.05, r * 0.3], [r * 0.5, r * 0.02], [0.05, -0.08]], 22).tube([0, 0, 0], [0, r * 0.75, 0], 0.05, 0.05, 5).paint(...IRON).lathe([[0.05, r * 0.7], [0.16, r * 0.75], [0.05, r * 0.88]], 8)
  }
  b.move()
  const air = boards.text("ON AIR", { back: "#2a0508", color: "#ff3b3b", w: 384, h: 128 })
  boards.hang(air, { x: x + 28, y: 15, z: z + 8.75, w: 10, h: 3.3, glow: 2.2 })
  boards.hang(boards.text("RADIO STUDIO  98.4 FM", { back: "#101418", w: 768, h: 72 }), { x: x - 9, y: 14.6, z: z + 5.12, w: 32, h: 3, glow: 1.3 })
}

function bookshop(b, boards) {
  const { x, z } = S.Journal
  // An open book the size of a bus, its pages curling away from the spine.
  b.move(x, G0, z + 15).paint("#7d2b23", { rough: 0.6 }).box(0, 0, 0, 15, 0.5, 8.4)
  const page = (u) => 0.5 + 2.5 * Math.sin(Math.pow(u, 0.62) * Math.PI) * (1 - u * 0.45) + 0.4 * (1 - u)
  for (const s of [-1, 1]) {
    b.paint("#f1eadb", { rough: 0.9 }).sheet((u, v) => (s > 0 ? [u * 7.1, page(u), 3.8 - v * 7.6] : [-7.1 + u * 7.1, page(1 - u), 3.8 - v * 7.6]), 20, 1)
    for (const e of [-3.8, 3.8]) for (let k = 0; k < 20; k++) { const p = k / 20, q = (k + 1) / 20, A = [s * p * 7.1, 0.5, e], B = [s * q * 7.1, 0.5, e], C = [s * q * 7.1, page(q), e], D = [s * p * 7.1, page(p), e]; b.paint(k % 2 ? "#e2d8c4" : "#d5cab3", { rough: 0.9 }); if (s * e > 0) b.quad(A, B, C, D); else b.quad(B, A, D, C) }
    b.quad(...[[s * 7.1, 0.5, 3.8], [s * 7.1, 0.5, -3.8], [s * 7.1, page(1), -3.8], [s * 7.1, page(1), 3.8]][s > 0 ? "slice" : "reverse"]())
    b.paint("#5c5548", { rough: 0.9 })
    for (let r = 0; r < 9; r++) for (let k = 3; k < 17; k++) { if ((k * 7 + r * 5) % 13 === 0) continue; const p = k / 20, q = p + 0.036; b.quad(...[[s * p * 7.1, page(p) + 0.03, -2.9 + r * 0.72], [s * p * 7.1, page(p) + 0.03, -2.66 + r * 0.72], [s * q * 7.1, page(q) + 0.03, -2.66 + r * 0.72], [s * q * 7.1, page(q) + 0.03, -2.9 + r * 0.72]][s > 0 ? "slice" : "reverse"]()) }
  }
  const r = dice(12), dye = ["#a33b2b", "#2f5f7e", "#d0a13a", "#46765a", "#6b4a86", "#c56f3c"]
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) b.move(x + s * 20, G0 + k * 1.32, z + 3.2, r.range(-0.16, 0.16)).paint(dye[(k + (s > 0 ? 2 : 0)) % 6], { rough: 0.55 }).box(0, 0, 0, 5.4, 0.16, 4).box(0, 1.14, 0, 5.4, 0.16, 4).box(-2.62, 0, 0, 0.18, 1.3, 4).paint("#efe7d6", { rough: 0.95 }).box(0.06, 0.16, 0, 5, 0.98, 3.7)
  b.move()
  boards.hang(boards.text("THE BOOKSHOP", { font: FONT.serif, back: "#17261f", color: "#f1d9a0", w: 640, h: 96 }), { x, y: 12.6, z: z + 0.2, w: 22, h: 3.3, glow: 0.9 })
}

// Raised neon lettering, facing the street on the two brick wings.
function codeSign(b, prompt, scale) {
  const stroke = (x, y, u, v) => b.tube([x * scale, y * scale, 0], [u * scale, v * scale, 0], 0.095 * scale)
  if (prompt) {
    stroke(-1.2, 0.7, -0.38, 0)
    stroke(-0.38, 0, -1.2, -0.7)
    stroke(-0.15, -0.7, 1.05, -0.7)
  } else {
    for (const side of [-1, 1]) {
      stroke(side * 0.7, 0.57, side * 1.3, 0)
      stroke(side * 1.3, 0, side * 0.7, -0.57)
    }
    stroke(-0.29, -0.84, 0.29, 0.84)
  }
}

function school(b, boards) {
  const { x, z } = S.Skills, front = z - 11
  b.move(x, G0, front).paint(...PALE).box(0, 0, 2.2, 14, 0.7, 5.4)
  for (let k = 0; k < 4; k++) b.move(x - 5.4 + k * 3.6, G0 + 0.7, front + 4).lathe([[0.62, 0], [0.5, 0.3], [0.42, 8], [0.6, 8.4]], 16)
  b.move(x, G0 + 9.1, front + 2.2).box(0, 0, 0, 14.4, 1.4, 5.8).slab([[-7.4, 1.4], [7.4, 1.4], [0, 4.4]], 5.8)
  b.move(x, G0 + 15.2, z - 20).box(0, 0, 0, 7, 4, 7).box(0, 4, 0, 7.8, 0.5, 7.8)
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(s * 2.5, 4.5, t * 2.5, 0.7, 4, 0.7)
  b.box(0, 8.5, 0, 6.6, 0.5, 6.6).paint(...COPPER).lathe([[3.4, 9], [3.2, 10.6], [2.2, 12.2], [0.4, 13.2], [0.05, 16]], 16).paint(...GOLD).box(0.5, 15.6, 0, 1.8, 0.2, 0.08).paint(...WARM).lathe([[0.02, 5], [0.7, 5.6], [0.02, 6.4]], 10)
  b.move(x, G0, z + 8).paint(...PALE).lathe([[1.5, 0], [1.5, 0.5], [0.3, 0.6]], 16).paint("#d5d8da", { rough: 0.3, metal: 0.8 }).tube([0, 0.5, 0], [0, 12, 0], 0.09, 0.06, 8).paint(...GOLD).lathe([[0.02, 12], [0.16, 12.15], [0.02, 12.3]], 8)
  for (const side of [-1, 1]) {
    b.move(x + 36 * side, G0 + 7, z + 11.1).paint(...IRON).box(0, -2.6, 0, 8, 5.2, 0.32)
      .paint("#0b1822").box(0, -2.4, 0.16, 7.6, 4.8, 0.08)
    b.move(x + 36 * side, G0 + 7, z + 11.48).paint(side < 0 ? "#4eeac6" : "#ffc264", { glow: 0.72 })
    codeSign(b, side < 0, 2)
  }
  // Paths over the lawn, benches either side, a hoop for the break.
  b.move().paint("#a39f95", { rough: 0.92, surface: "pavers" }).box(x, G0 + 0.01, z + 11, 5, 0.03, 43, "b").box(x, G0 + 0.015, z + 8, 50, 0.03, 4, "b")
  b.paint("#3f5f86", { rough: 0.85 }).box(x + 27, G0 + 0.02, z + 22, 15, 0.03, 13, "b").paint("#f0efe9", { rough: 0.7 }).box(x + 27, G0 + 0.05, z + 22, 14, 0.01, 0.1, "b")
  for (const s of [-1, 1]) b.paint(...IRON).tube([x + 27, G0, z + 22 + s * 7.6], [x + 27, G0 + 3.6, z + 22 + s * 7.6], 0.1, 0.1, 7).paint("#f4f4f0", { rough: 0.4 }).box(x + 27, G0 + 2.9, z + 22 + s * 6.8, 1.8, 1.1, 0.06).paint("#e2571f", { rough: 0.5 }).move(x + 27, G0 + 3.05, z + 22 + s * 6.5).lathe([[0.22, 0], [0.25, 0], [0.25, 0.04], [0.22, 0.04]], 14).move()
  boards.hang(boards.text("TECH SCHOOL", { font: FONT.serif, back: "#e4ddcc", color: "#5a2d20", w: 512, h: 72 }), { x, y: G0 + 9.8, z: front + 5.14, w: 9.6, h: 1.1, glow: 0.35 })
  return { x: x + 0.1, y: G0 + 10.4, z: z + 8 }
}

function lake(b) {
  const { x, z, rx, rz } = LAKE, r = dice(45)
  for (let k = 0; k < 74; k++) { const a = (k / 74) * Math.PI * 2, s = r.range(0.45, 1.15); b.move(x + Math.cos(a) * (rx + 0.2), G0 - 0.2, z + Math.sin(a) * (rz + 0.2), r() * 6).paint(r.pick(["#8c857a", "#777168", "#9c9486"]), { rough: 0.95, surface: "rock" }).lathe([[0.9 * s, 0], [0.95 * s, 0.25 * s], [0.6 * s, 0.6 * s], [0.02, 0.72 * s]], 7, false) }
  // Bandshell: five arches, each a little smaller, glowing from inside.
  const sx = S.Music.x, sz = S.Music.z - 23
  b.move(sx, G0, sz).paint("#7a5a40", { rough: 0.7, surface: "wood" }).box(0, 0, 0.5, 23, 1.1, 11).paint("#e4ddcc", { rough: 0.6 })
  const glow = ["#ff5a7a", "#ff8a4d", "#ffc24d", "#4dd6b8", "#5a8bff"]
  for (let k = 0; k < 5; k++) {
    const R = 11.4 - k * 1.5, front = 4.6 - k * 1.9, back = front - 2.1, q = R - 0.55
    b.paint("#efe9dc", { rough: 0.55 }).sheet((u, v) => { const a = u * Math.PI; return [Math.cos(a) * R, 1.1 + Math.sin(a) * R, front - v * (front - back)] }, 28, 1)
    b.sheet((u, v) => { const a = Math.PI - u * Math.PI, m = q + v * 0.55; return [Math.cos(a) * m, 1.1 + Math.sin(a) * m, front] }, 28, 1)
    b.sheet((u, v) => { const a = Math.PI - u * Math.PI; return [Math.cos(a) * q, 1.1 + Math.sin(a) * q, front - v * (front - back)] }, 28, 1)
    b.paint(glow[k], { glow: 0.34 }).sheet((u, v) => { const a = Math.PI - u * Math.PI, m = q - 0.02 - v * 0.95; return [Math.cos(a) * m, 1.1 + Math.sin(a) * m, back + 0.06] }, 28, 1)
  }
  b.paint("#d9cfbb", { rough: 0.8 }).slab(arc(4.9, 0, Math.PI, 20, 0, 1.1), 0.3)
  // A guitar taller than a house, because this is where Aayush practises.
  const gx = sx + 30, gz = S.Music.z - 20, body = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, y = Math.sin(a), w = 2.35 + 0.55 * Math.cos(a * 2 + Math.PI) * -1 - 0.35 * y; return [Math.cos(a) * w * (1 - 0.32 * Math.exp(-((y - 0.18) ** 2) * 14)), 3.6 + y * 3.1] })
  b.move(gx, G0, gz, -0.45).paint("#2f3336", { rough: 0.3, surface: "granite" }).box(0, 0, 0, 4, 0.7, 2.4).paint("#7b2f16", { rough: 0.25 }).slab(body, 1.1).paint("#c9772b", { rough: 0.2 }).at(b.matrix.clone().multiply(b0.clone().makeTranslation(0, 0, 0.57))).slab(body.map(([u, v]) => [u * 0.94, 3.6 + (v - 3.6) * 0.95]), 0.06)
  b.paint("#1a100a", { rough: 0.5 }).slab(arc(0.62, 0, 6.02, 20, 0, 4.5), 0.09).box(0, 2.35, 0.05, 1.5, 0.28, 0.16).box(0, 5.4, 0, 0.62, 5.4, 0.2).paint("#c9772b", { rough: 0.3 }).box(0, 10.8, 0, 0.9, 1.5, 0.22).paint("#e9e2cf", { rough: 0.3, metal: 0.5 })
  for (let k = 0; k < 6; k++) b.tube([-0.2 + k * 0.08, 2.5, 0.2], [-0.2 + k * 0.08, 11, 0.16], 0.012, 0.012, 3, false)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(s * 0.58, 10.98 + k * 0.42, 0, 0.26, 0.16, 0.12)
  b.move()
}

function villa(b, boards) {
  const { x, z } = S.About, white = ["#f1eee6", { rough: 0.7, surface: "plaster" }], wood = ["#9a6840", { rough: 0.7, surface: "wood" }]
  const glazed = (cx, y, cz, w, h) => { b.paint(...IRON); for (let k = 0; k <= Math.round(w / 2.2); k++) b.box(cx - w / 2 + (k * w) / Math.round(w / 2.2), y, cz + 0.05, 0.09, h, 0.14); b.box(cx, y + h - 0.06, cz + 0.05, w, 0.12, 0.14) }
  b.move(x - 10, G0, z - 16).paint(...white).box(0, 0, 0, 30, 0.4, 15).box(0, 4.2, 0.6, 33, 0.5, 18).box(0, 0.4, -5, 30, 3.8, 5).box(-14.6, 0.4, 0, 0.8, 3.8, 15)
  glazed(-2, 0.4, 5.6, 24.6, 3.8)
  b.paint(...wood).box(12.4, 0.4, 2.5, 5, 3.8, 10)
  b.paint(...white).box(-5, 4.7, -1.5, 19, 0.2, 11).box(-5, 8.5, -0.8, 21, 0.45, 13.5).box(-5, 4.7, -4.5, 19, 3.8, 5).box(4.2, 4.7, -1, 0.7, 3.8, 10)
  glazed(-5.4, 4.8, 3.4, 18, 3.7)
  b.paint(...GLASS).box(-5, 4.7, 8.2, 20, 1, 0.05).box(9, 4.7, 8.2, 8, 1, 0.05)
  // Garage with a slatted door, and a carport roof.
  b.move(x + 13, G0, z - 9).paint(...white).box(0, 0, 0, 15, 4.4, 22, "b").box(0, 4.4, 0, 16.4, 0.45, 24)
  for (let k = 0; k < 12; k++) b.paint(...wood).box(0, 0.1 + k * 0.29, 11.05, 6.4, 0.25, 0.1)
  b.paint(...LAMP).box(-5, 3, 11.1, 0.3, 0.7, 0.2).box(5, 3, 11.1, 0.3, 0.7, 0.2)
  // Pool terrace and loungers, hedges round the plot, a drive to the street.
  b.move(x - 11, G0, z + 8).paint("#d8d2c4", { rough: 0.85, surface: "pavers" }).box(0, 0, 0, 22, 0.32, 12).paint("#bfe9ef", { rough: 0.2 }).box(0, 0.32, 5, 19, 0.12, 0.5).box(0, 0.32, -4.4, 19, 0.12, 0.5).box(-9.4, 0.32, 0.3, 0.5, 0.12, 9).box(9.4, 0.32, 0.3, 0.5, 0.12, 9)
  for (let k = 0; k < 4; k++) b.paint("#f7f4ec", { rough: 0.8 }).box(-7 + k * 2.6, 0.55, -5.6 + 0.2, 0.8, 0.1, 1.5).quad([-7.4 + k * 2.6, 0.62, -6], [-6.6 + k * 2.6, 0.62, -6], [-6.6 + k * 2.6, 1.15, -6.6], [-7.4 + k * 2.6, 1.15, -6.6])
  b.move().paint("#b1aca1", { rough: 0.92, surface: "pavers" }).box(x + 13, G0, z + 17.5, 7, 0.04, 31, "b").box(x - 1, G0, z + 15, 3, 0.04, 36, "b")
  b.paint("#4e6a28", { rough: 0.8, surface: "leaves" })
  for (const [hx, hz, w, d] of [[x - 26, z + 27, 34, 1.1], [x + 5.5, z + 27, 5, 1.1], [x + 29, z + 27, 20, 1.1], [x - 43, z + 0.5, 1.1, 54], [x + 39.5, z + 0.5, 1.1, 54]]) b.box(hx, G0, hz, w, 1.35, d, "b")
  b.paint(...white).box(x - 7.6, G0, z + 27, 1, 2.1, 1).box(x + 2.4, G0, z + 27, 1, 2.1, 1).paint(...LAMP).box(x - 7.6, G0 + 2.1, z + 27, 0.5, 0.35, 0.5).box(x + 2.4, G0 + 2.1, z + 27, 0.5, 0.35, 0.5)
  boards.hang(boards.text("HOME", { font: FONT.thin, back: "#9a6840", color: "#fff6e6", w: 256, h: 96 }), { x: x + 2.4, y: G0 + 2.6, z: z - 8.4, w: 4.2, h: 1.5, glow: 1.2 })
}

// Two chip murals recessed beneath the lab's project posters. The same traces
// join the static city batch on Low and share a single animated mesh otherwise.
function circuits(b, traces) {
  const { x, z } = S.Projects
  for (const wing of [-1, 1]) {
    const cx = x + wing * 21, face = z + 20.3, tint = wing < 0 ? "#31dceb" : "#af8aff"
    b.move(cx, 3.36, face).paint(...IRON).box(0, -2.54, -0.16, 17, 5.08, 0.33)
      .paint("#091723", { rough: 0.28 }).box(0, -2.4, 0, 16.7, 4.8, 0.08)
      .paint(tint, { glow: 0.22 }).box(0, -1.53, 0.09, 3.06, 3.06, 0.1)
      .paint("#101622", { metal: 0.5 }).box(0, -1.45, 0.16, 2.9, 2.9, 0.16)
    b.move(cx, 3.36, face + 0.34).paint("#d5fbff", { glow: 0.71 })
    codeSign(b, wing < 0, 0.87)
    for (const side of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const h = i * 0.34, end = 7.82 - ((i + 3) % 3) * 0.67
        const bend = 3.95 - Math.abs(i) * 0.57
        const path = [[1.53, h], [bend, h], [bend + 1, h * 1.95], [end, h * 1.95]]
        traces.move(cx, 3.36, face + 0.095).paint(i % 2 ? tint : "#5c91bf", { glow: 0.11 })
        for (let j = 1; j < path.length; j++) {
          const [a, y] = path[j - 1], [u, v] = path[j]
          traces.tube([a * side, y, 0], [u * side, v, 0], 0.038, 0.038, 5, false)
        }
        b.move(cx, 3.36, face).paint(...GOLD).box(side * 1.68, h - 0.07, 0.12, 0.34, 0.14, 0.14)
          .paint(tint, { glow: 0.33 }).tube([end * side, h * 1.95, 0.04], [end * side, h * 1.95, 0.14], 0.105)
      }
    }
  }
  b.move()
}

function lab(b, boards) {
  const { x, z } = S.Projects, front = z + 20
  // A thin bright line runs round the tower at every twist.
  for (let k = 0; k <= TWIST.levels; k += 1) {
    const a = k * TWIST.turn, r = 17.5 * (1 - 0.018 * k) + 0.25, y = TWIST.y + k * TWIST.high + 0.2
    b.move(x, y, z - 3, -a).paint(k % 3 ? "#dfe9ef" : "#8a6bff", { rough: 0.3, glow: k % 3 ? 0.13 : 0.4 }).sheet((u, v) => { const t = -u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = r / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2); return [c * q, v * 0.35, s * q] }, 48, 1)
  }
  // Canopy and a ring sculpture on the forecourt.
  b.move(x, G0, front).paint("#e8e8e6", { rough: 0.4 }).box(0, 6, 3.4, 26, 0.35, 7).paint(...LAMP)
  for (let k = 0; k < 7; k++) b.box(-10.5 + k * 3.5, 5.95, 3.4, 0.3, 0.06, 5, "t")
  b.paint(...IRON)
  for (const s of [-1, 1]) b.tube([s * 12, 0, 6.2], [s * 12, 6, 6.2], 0.16, 0.16, 8)
  for (const s of [-1, 1]) {
    b.move(x + s * 26, G0, front + 6).paint("#2f3336", { rough: 0.3, surface: "granite" }).box(0, 0, 0, 3.6, 0.7, 2.2)
    for (let k = 0; k < 3; k++) {
      const m = b0.clone().makeRotationY(k * 1.05 + s).multiply(b0.clone().makeRotationX(0.5 + k * 0.7)).setPosition(x + s * 26, G0 + 3.8, front + 6)
      b.at(m).paint(["#8a6bff", "#22c9e8", "#e9edf0"][k], { rough: 0.15, metal: k === 2 ? 1 : 0, glow: k === 2 ? 0 : 0.4 }).sheet((u, v) => { const t = u * Math.PI * 2, p = v * Math.PI * 2, R = 2.7 - k * 0.45; return [(R + 0.13 * Math.cos(p)) * Math.cos(t), 0.13 * Math.sin(p), -(R + 0.13 * Math.cos(p)) * Math.sin(t)] }, 40, 7)
    }
  }
  b.move()
  const shots = caseStudies.map((p, i) => poster(boards, p, i))
  shots.slice(0, 5).forEach((art, i) => boards.hang(art, { x: x - 26 + i * 13, y: 8.5, z: front + 0.12, w: 11.6, h: 4.3, glow: 1.5 }))
  boards.hang(boards.text("DESIGN LAB", { font: FONT.thin, back: "#0b0c12", w: 512, h: 72 }), { x, y: G0 + 6.9, z: front + 6.95, w: 11, h: 1.35, glow: 1.6 })
  return shots
}

function lighthouse(b, boards) {
  const { x, z } = S.Contact, L = LIGHT, r = dice(9)
  b.move(L.x, G0, L.z).paint("#8f8a80", { rough: 0.95, surface: "stone" }).lathe([[7, 0], [6.6, 1.4], [6.2, 1.5]], 26).lathe([[6.2, 1.5], [0.02, 1.5]], 26)
  for (let k = 0; k < 6; k++) { const y0 = 1.5 + k * 5, R = (y) => 4.7 - (y / 32) * 1.7; b.paint(k % 2 ? "#c1301f" : "#f3efe6", { rough: 0.5 }).lathe([[R(y0), y0], [R(y0 + 5), y0 + 5]], 32) }
  b.paint(...IRON).lathe([[3, 31.5], [4.6, 32.2], [4.6, 32.6], [2.6, 32.6]], 28)
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; b.tube([Math.cos(a) * 4.4, 32.6, Math.sin(a) * 4.4], [Math.cos(a) * 4.4, 33.8, Math.sin(a) * 4.4], 0.045, 0.045, 4, false) }
  b.lathe([[4.36, 33.75], [4.46, 33.75], [4.46, 33.85], [4.36, 33.85]], 28)
  b.paint("#d8e6e8", { rough: 0.05, metal: 0.3, glow: 0.12 }).lathe([[2.4, 32.6], [2.4, 36.4]], 12, false).paint("#fff3cf", { glow: 0.98 }).lathe([[0.02, 33.4], [0.8, 34], [0.8, 35], [0.02, 35.6]], 14).paint("#c1301f", { rough: 0.5 }).lathe([[2.9, 36.4], [2.7, 36.9], [1.4, 38.4], [0.25, 39.2], [0.05, 41.5]], 20)
  for (let k = 0; k < 4; k++) b.paint("#ffd9a0", { glow: 0.3 }).box(0, 6 + k * 6.6, 4.72 - ((6 + k * 6.6) / 32) * 1.7 - 0.25, 0.9, 1.5, 0.4)
  b.paint("#3b2a1c", { rough: 0.7 }).box(0, 1.5, 4.4, 1.7, 3, 0.7)
  // The keeper's cottage.
  b.move(x - 14, G0, z - 9).paint("#f3efe6", { rough: 0.85, surface: "plaster" }).box(0, 0, 0, 16, 4.2, 10, "b").slab([[-8, 4.2], [8, 4.2], [8, 4.21], [-8, 4.21]], 10)
  b.paint("#9a3a28", { rough: 0.8, surface: "tiles" }).quad([-9, 3.9, 6], [9, 3.9, 6], [9, 7.4, 0], [-9, 7.4, 0]).quad([9, 3.9, -6], [-9, 3.9, -6], [-9, 7.4, 0], [9, 7.4, 0]).paint("#f3efe6", { rough: 0.85 })
  for (const s of [-1, 1]) b.quad([s * 8, 4.2, s * 5], [s * 8, 4.2, s * -5], [s * 8, 7, 0], [s * 8, 7, 0])
  b.paint("#a5563f", { rough: 0.9, surface: "brick" }).box(4.6, 5, -1.6, 1.3, 4, 1.3).paint("#2f5f7e", { rough: 0.5 }).box(0, 0, 5.02, 1.4, 2.6, 0.1)
  for (const u of [-5, -2.6, 2.6, 5]) b.paint("#ffd9a0", { rough: 0.2, glow: 0.24 }).box(u, 1.2, 5.02, 1.3, 1.5, 0.08).paint("#2f5f7e", { rough: 0.5 }).box(u - 0.95, 1.1, 5.04, 0.5, 1.7, 0.08).box(u + 0.95, 1.1, 5.04, 0.5, 1.7, 0.08)
  for (let k = 0; k < 46; k++) { const a = r() * 6.28, d = r.range(8, 13), s = r.range(0.6, 1.9); b.move(L.x + Math.cos(a) * d, G0 - 0.2, L.z + Math.sin(a) * d * 0.9, r() * 6).paint(r.pick(["#6d675d", "#7d766b", "#5d584f"]), { rough: 0.95, surface: "rock" }).lathe([[1.1 * s, 0], [1.15 * s, 0.3 * s], [0.7 * s, 0.85 * s], [0.02, 1.05 * s]], 6, false) }
  b.move()
  boards.hang(boards.text("THE LIGHTHOUSE", { font: FONT.serif, back: "#2f5f7e", w: 512, h: 72 }), { x: x - 14, y: 3.62, z: z - 3.75, w: 9, h: 0.95, glow: 0.7 })
}

/** The terrace at the top of the hill road, with a turntable in the middle for showing off cars. */
function lookout(b) {
  const { x, y, z, r, gate } = LOOKOUT, at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d]
  b.move(x, y, z).paint("#b9b0a0", { rough: 0.8, surface: "granite" }).lathe([[r - 0.6, -2.2], [r + 0.15, -1], [r + 0.15, 0.02], [r - 2.6, 0.02]], 72)
  b.paint("#2a2c30", { rough: 0.45, surface: "granite" }).lathe([[r - 2.6, 0.02], [r - 3.1, 0.02]], 72).paint("#8b857b", { rough: 0.7, surface: "pavers" }).lathe([[r - 3.1, 0.02], [3.4, 0.02]], 72)
  b.paint("#ffca86", { glow: 0.63 }).lathe([[3.46, 0.02], [3.46, 0.06], [3.36, 0.07]], 72).paint("#17181b", { rough: 0.16, metal: 0.35 }).lathe([[3.36, 0.03], [3.34, 0.12], [3.26, 0.13], [0.02, 0.13]], 72)
  b.paint("#4a4d52", { rough: 0.3, metal: 0.8 }).lathe([[2.72, 0.135], [2.66, 0.135]], 72)
  for (let k = 0; k < 7; k++) { const [u, v] = at(0.35 + k * 0.4, r - 1.6), foot = land(x + u, z + v) - y; if (foot < -1.6) b.paint("#8f8779", { rough: 0.85, surface: "concrete" }).tube([u, foot - 1, v], [u, -1, v], 0.5, 0.42, 10) }
  // Steel rails with thin cables keep the view open; the hill side has a low stone wall.
  const n = 64, open = (a) => Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate))) < 0.46
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = ((k + 1) / n) * Math.PI * 2, mid = (a + c) / 2
    if (open(mid)) continue
    const [ax, az] = at(a, r - 0.15), [cx, cz] = at(c, r - 0.15)
    if (Math.sin(mid) < -0.55) { b.move(x + (ax + cx) / 2, y, z + (az + cz) / 2, -mid + Math.PI / 2).paint("#a89f8e", { rough: 0.9, surface: "stone" }).box(0, 0, 0, 1.36, 0.75, 0.42).paint("#cfc6b6", { rough: 0.7 }).box(0, 0.75, 0, 1.38, 0.08, 0.52).move(x, y, z); continue }
    b.paint(...IRON).tube([ax, 0, az], [ax, 1.02, az], 0.028, 0.028, 5).paint("#8d9297", { rough: 0.25, metal: 0.9 }).tube([ax, 1.04, az], [cx, 1.04, cz], 0.035, 0.035, 6, false)
    for (const h of [0.26, 0.52, 0.78]) b.tube([ax, h, az], [cx, h, cz], 0.007, 0.007, 3, false)
  }
  for (const a of [1.2, 1.95]) {
    const [u, v] = at(a, r - 0.75)
    b.move(x + u, y, z + v, Math.PI / 2 - a).paint("#2f4a52", { rough: 0.4, metal: 0.6 }).tube([0, 0, 0], [0, 1.15, 0], 0.07, 0.05, 8).box(0, 1.15, 0, 0.34, 0.24, 0.3).tube([-0.09, 1.28, 0.1], [-0.09, 1.26, 0.38], 0.07, 0.08, 10).tube([0.09, 1.28, 0.1], [0.09, 1.26, 0.38], 0.07, 0.08, 10)
  }
  b.move()
}

function cafe(b, boards) {
  const { x, z, w, d } = CAFE
  b.move(x, 0, z).paint("#a87a4e", { rough: 0.75, surface: "wood" }).box(0, 0, 0, w + 12, 0.3, d + 7).paint("#f1ece0", { rough: 0.7 }).box(0, 0.3, 1.5, w, 0.12, d - 2).box(0, 3.9, 1, w + 3, 0.5, d + 2.4).paint("#9a6840", { rough: 0.7, surface: "wood" }).box(0, 0.4, 6.2, w, 3.5, 0.3).box(-w / 2 + 0.2, 0.4, 1.6, 0.4, 3.5, d - 3)
  // Open service windows, with a recessed bar behind the frames.
  b.paint(...IRON).box(w / 2 - 0.2, 0.4, 1.6, 0.22, 3.5, d - 3)
  for (let k = 0; k <= 8; k++) b.box(-w / 2 + (k * w) / 8, 0.4, -3.66, 0.09, 3.5, 0.12)
  b.paint("#b27648", { rough: 0.7, surface: "wood" }).box(0, 0.3, -2.85, w, 1.06, 1.4)
    .paint(...STONE).box(0, 1.36, -2.9, w, 0.09, 1.65)
    .paint(...WARM).box(0, 1.28, -3.57, w, 0.035, 0.04)
  b.paint("#e1ab70", { glow: 0.038 }).box(0, 0.4, 1.2, w - 0.5, 3.5, 0.2)
  for (const h of [1.65, 2.48]) {
    b.paint(...IRON).box(0, h, 0.85, w - 0.5, 0.065, 0.52)
    for (let i = -19; i <= 19; i++) {
      if (Math.abs(i) < 5 || i % 7 === 0) continue
      b.paint(["#693320", "#165348", "#efe1c4"][Math.abs(i) % 3], { rough: 0.26 })
        .box(i * 0.52, h + 0.065, 0.8, 0.24, 0.3 + Math.abs(i % 4) * 0.06, 0.21)
    }
  }
  for (let k = 0; k < 8; k++) {
    const u = (k - 3.5) * w / 8
    b.paint(...IRON).tube([u, 3.9, -2.6], [u, 2.87, -2.6], 0.018)
      .tube([u, 2.67, -2.6], [u, 2.9, -2.6], 0.28, 0.08)
      .paint(...LAMP).tube([u, 2.61, -2.6], [u, 2.67, -2.6], 0.15, 0.26)
  }
  for (const u of [-6, 6]) {
    b.paint(...IRON).box(u, 1.45, -2.84, 1.15, 0.55, 0.64)
      .paint(...GOLD).box(u, 1.85, -3.17, 1.16, 0.06, 0.04)
    for (const dx of [-0.32, 0, 0.32]) b.paint(...PALE).tube([u + dx, 2, -2.9], [u + dx, 2.14, -2.9], 0.065, 0.09)
  }
  const menu = boards.text("ESPRESSO   /   FILTER   /   CHAI", { font: FONT.mono, back: "#182824", color: "#ffe4b4", w: 768, h: 112 })
  boards.hang(menu, { x, y: 2.45, z: z + 0.48, w: 5.6, h: 0.82, glow: 0.7, turn: Math.PI })
  b.paint("#d8573a", { rough: 0.8 })
  for (let k = 0; k < 11; k++) b.paint(k % 2 ? "#f6efe2" : "#d8573a", { rough: 0.85 }).quad([-w / 2 + ((k + 1) * w) / 11, 3.7, -3.6], [-w / 2 + (k * w) / 11, 3.7, -3.6], [-w / 2 + (k * w) / 11, 2.95, -5.8], [-w / 2 + ((k + 1) * w) / 11, 2.95, -5.8]).quad([-w / 2 + (k * w) / 11, 3.68, -3.6], [-w / 2 + ((k + 1) * w) / 11, 3.68, -3.6], [-w / 2 + ((k + 1) * w) / 11, 2.93, -5.8], [-w / 2 + (k * w) / 11, 2.93, -5.8])
  b.move()
  // Festoon cables clear the parasols even at the bottom of each span.
  b.move(x, 0, z - 9.25)
  for (const post of [-11, 0, 11]) b.paint(...IRON).box(post, 0.3, 0, 0.085, 3.9, 0.085)
  for (const start of [-11, 0]) {
    let last = [start, 4.15, 0]
    for (let i = 1; i <= 10; i++) {
      const t = i / 10, h = 4.15 - 2.8 * t * (1 - t), at = start + 11 * t
      const next = [at, h, 0]
      b.paint(...IRON).tube(last, next, 0.016, 0.016, 4, false)
      if (i < 10) b.tube(next, [at, h - 0.12, 0], 0.026, 0.04, 5)
        .paint(...LAMP).tube([at, h - 0.12, 0], [at, h - 0.22, 0], 0.067, 0.045, 7)
      last = next
    }
  }
  b.move()
  // A coffee cup in fat pixels, lit like neon.
  const cup = boards.art(256, 256, (g) => {
    g.fillStyle = "#160c08"
    g.fillRect(0, 0, 256, 256)
    ;["....s..s....", "...s..s.....", "....s..s....", "............", ".cccccccc...", ".cwwwwwwcccc", ".cbbbbbbc..c", ".cbbbbbbc..c", ".cbbbbbbcccc", ".cbbbbbbc...", "..cccccc....", "cccccccccc.."].forEach((row, j) => [...row].forEach((p, i) => { if (p === ".") return; g.fillStyle = { s: "#ffd9b0", c: "#ff8a4d", w: "#fff4e2", b: "#7a3b1c" }[p]; g.fillRect(14 + i * 19, 14 + j * 19, 18, 18) }))
  })
  boards.hang(cup, { x: x - 7.5, y: 6.9, z: z - 3, w: 4.6, h: 4.6, glow: 2, turn: Math.PI }).hang(cup, { x: x - 7.5, y: 6.9, z: z - 2.9, w: 4.6, h: 4.6, glow: 2 })
  const name = boards.text("PIXEL CAFÉ", { font: FONT.mono, back: "#160c08", color: "#ffb27a", w: 512, h: 96 })
  boards.hang(name, { x: x + 2.4, y: 5.5, z: z - 3, w: 13, h: 2.2, glow: 1.7, turn: Math.PI }).hang(name, { x: x + 2.4, y: 5.5, z: z - 2.9, w: 13, h: 2.2, glow: 1.7 })
}

function pier(b, boards) {
  const { x, half, from, to, y } = PIER, wide = 21, turn = to - 42
  b.move().paint("#8a6a4a", { rough: 0.85, surface: "wood" })
  b.quad([x - half, y, from + 14], [x + half, y, from + 14], [x + half, 0.02, from - 6], [x - half, 0.02, from - 6])
  b.box(x, y - 0.35, (from + 14 + turn) / 2, half * 2, 0.35, turn - from - 14).box(x, y - 0.35, (turn + to) / 2, wide * 2, 0.35, to - turn)
  b.paint("#5a4632", { rough: 0.95, surface: "wood" })
  for (let k = from + 6; k <= to; k += 8) for (const s of k > turn ? [-1, -0.33, 0.33, 1] : [-1, 1]) b.tube([x + s * ((k > turn ? wide : half) - 0.6), -9, k], [x + s * ((k > turn ? wide : half) - 0.6), y - 0.3, k], 0.32, 0.28, 7, false)
  b.paint("#e8e4da", { rough: 0.6 })
  const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2.4); for (let k = 0; k <= n; k++) b.box(x0 + ((x1 - x0) * k) / n, y, z0 + ((z1 - z0) * k) / n, 0.1, 1.1, 0.1, "b"); for (const h of [0.55, 1.05]) b.tube([x0, y + h, z0], [x1, y + h, z1], 0.045, 0.045, 5) }
  for (const s of [-1, 1]) { rail(x + s * half, from + 14, x + s * half, turn); rail(x + s * half, turn, x + s * wide, turn); rail(x + s * wide, turn, x + s * wide, to) }
  rail(x - wide, to, x + wide, to)
  // Striped booths and strings of bulbs.
  const dye = ["#d8432f", "#2f7ea8", "#e0a02c", "#3f9a6a", "#9a4fa0", "#e06a3a"], stalls = ["SALT WATER TAFFY", "RING TOSS", "LEMONADE", "HOT DOGS", "BALLOON DARTS", "SOFT SERVE"]
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1, bz = from + 30 + k * 11, turn = (-s * Math.PI) / 2, bx = x + s * (half - 2.6), sign = boards.text(stalls[k], { font: FONT.fat, back: dye[k], color: "#fff3d6", w: 400, h: 56 })
    b.move(bx, y, bz, turn).paint("#f4eee0", { rough: 0.8 }).box(0, 0, -0.9, 4.4, 2.6, 1.8, "b").paint(dye[k], { rough: 0.7 }).box(0, 0, 0.2, 4.4, 1, 0.7, "b").paint(...WARM).box(0, 1.1, 0.02, 3.8, 1.2, 0.06)
    boards.hang(sign, { x: bx - s * 1.33, y: y + 2.2, z: bz, w: 4.8, h: 0.46, turn, glow: 1.1 }).hang(sign, { x: bx + s * 1.86, y: y + 1.75, z: bz, w: 3.9, h: 0.56, turn: turn + Math.PI, glow: 0.8 })
    // Planks behind, prizes and jars in front, and a row of bulbs under the awning.
    for (let i = 0; i < 5; i++) b.paint(i % 2 ? "#f4eee0" : dye[k], { rough: 0.8 }).box(0, i * 0.52, -1.82, 4.42, 0.5, 0.05)
    b.paint("#e9e0cc", { rough: 0.7 }).box(0, 1, 0.22, 4.5, 0.06, 0.86).box(0, 1.68, 0.16, 3.7, 0.04, 0.24)
    for (let i = 0; i < 22; i++) {
      const low = i < 11, px = -1.7 + (i % 11) * 0.34, r = 0.09 + ((i * 7 + k * 5) % 5) * 0.012
      b.move(bx - s * 0.2 - s * (low ? 0.08 : 0), y + (low ? 1.06 : 1.72), bz - Math.sin(turn) * px, turn).paint(dye[(i * 5 + k) % 6], { rough: 0.35 }).lathe(k % 2 ? [[0.02, 0], [r, r * 0.7], [r, r * 1.5], [0.02, r * 2.2]] : [[r, 0], [r, r * 2], [r * 0.6, r * 2.3], [r * 0.6, r * 2.7], [0.01, r * 2.7]], 8)
    }
    b.move(bx, y, bz, turn)
    for (let i = 0; i < 9; i++) b.paint("#ffd9a0", { glow: 0.42 }).box(-2.2 + i * 0.55, 1.9, 1.24, 0.09, 0.11, 0.09)
    for (let i = 0; i < 8; i++) b.paint(i % 2 ? "#f4eee0" : dye[k], { rough: 0.85 }).quad([-2.4 + i * 0.6, 2.35, 1.3], [-1.8 + i * 0.6, 2.35, 1.3], [-1.8 + i * 0.6, 3.5, -0.9], [-2.4 + i * 0.6, 3.5, -0.9])
  }
  b.move()
  for (const s of [-1, 1]) for (let k = from + 14; k < turn; k += 12) {
    b.paint(...IRON).tube([x + s * half, y, k], [x + s * half, y + 5, k], 0.08, 0.06, 6)
    for (let i = 1; i < 12; i++) b.paint(["#ffd27a", "#ff8a6a", "#8ad0ff"][i % 3], { glow: 0.42 }).box(x + s * half, y + 5 - Math.sin((i / 12) * Math.PI) * 0.9, k + i, 0.13, 0.13, 0.13)
  }
  // The arch over the entrance.
  b.paint("#c8321f", { rough: 0.5 })
  for (const s of [-1, 1]) b.box(x + s * (half - 0.4), 0, from + 2, 0.9, 9, 0.9)
  b.box(x, 7.4, from + 2, half * 2, 2.6, 0.7)
  for (let i = 0; i < 24; i++) b.paint(...LAMP).box(x - half + 0.6 + (i * (half * 2 - 1.2)) / 23, 10, from + 2, 0.2, 0.2, 0.2).box(x - half + 0.6 + (i * (half * 2 - 1.2)) / 23, 7.25, from + 1.7, 0.16, 0.16, 0.16)
  const name = boards.text("GOLDEN PIER", { font: FONT.fat, back: "#c8321f", color: "#ffe6a6", w: 640, h: 96 })
  boards.hang(name, { x, y: 8.7, z: from + 1.6, w: 14.4, h: 2.1, glow: 1.2, turn: Math.PI }).hang(name, { x, y: 8.7, z: from + 2.4, w: 14.4, h: 2.1, glow: 1.2 })
}

/** The big wheel turns by itself: the shader spins the rim and carries the cabins round without tipping them. */
function wheel() {
  const b = new Build(), R = 19, hub = 22, n = 18
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]
  for (const s of [-1.3, 1.3]) {
    for (let k = 0; k < 72; k++) {
      const [x0, y0] = at((k / 72) * 6.28319, R), [x1, y1] = at(((k + 1) / 72) * 6.28319, R), [u0, v0] = at((k / 72) * 6.28319, R - 2), [u1, v1] = at(((k + 1) / 72) * 6.28319, R - 2)
      b.paint("#eceae4", { rough: 0.45, metal: 0.2 }).look[7] = 1
      b.tube([x0, y0, s], [x1, y1, s], 0.16, 0.16, 5, false).tube([u0, v0, s], [u1, v1, s], 0.1, 0.1, 4, false).tube(k % 2 ? [x0, y0, s] : [u0, v0, s], k % 2 ? [u1, v1, s] : [x1, y1, s], 0.06, 0.06, 4, false)
      b.paint("#ffffff", { glow: 0.4 }).look[7] = 2
      b.box(x0, y0 - 0.12, s * 1.16, 0.24, 0.24, 0.24)
    }
    for (let k = 0; k < n; k++) {
      const [x, y] = at((k / n) * 6.28319, R - 0.2)
      b.paint("#d8d6d0", { rough: 0.4, metal: 0.4 }).look[7] = 1
      b.tube([0, 0, s * 1.4], [x, y, s], 0.07, 0.07, 4, false)
      b.paint("#ffffff", { glow: 0.36 }).look[7] = 2
      for (let i = 2; i < 9; i++) b.box((x * i) / 9, (y * i) / 9 - 0.07, s * 1.36, 0.14, 0.14, 0.14)
    }
  }
  const dye = ["#d8432f", "#2f7ea8", "#e0a02c", "#3f9a6a", "#9a4fa0", "#e06a3a"]
  for (let k = 0; k < n; k++) {
    const part = (c, o) => { b.paint(c, o).look[7] = 10 + k; return b }
    part("#d8d6d0", { rough: 0.4, metal: 0.4 }).tube([0, 0, -1.4], [0, 0, 1.4], 0.08, 0.08, 6)
    part(dye[k % 6], { rough: 0.35 }).lathe([[0.02, -2.5], [0.9, -2.45], [1.05, -2.1], [1.05, -1.55], [1, -1.5]], 12)
    part(dye[k % 6], { rough: 0.35 }).lathe([[1.15, -0.6], [0.8, -0.25], [0.02, -0.12]], 12)
    for (let i = 0; i < 4; i++) part("#d8d6d0", { rough: 0.4 }).tube([Math.cos(i * 1.57 + 0.78) * 0.98, -1.55, Math.sin(i * 1.57 + 0.78) * 0.98], [Math.cos(i * 1.57 + 0.78) * 1.02, -0.55, Math.sin(i * 1.57 + 0.78) * 1.02], 0.05, 0.05, 4, false)
    part("#ffdfae", { glow: 0.4 }).box(0, -0.5, 0, 0.5, 0.1, 0.5)
  }
  b.paint("#c9c6be", { rough: 0.5, metal: 0.3 }).tube([0, 0, -2.4], [0, 0, 2.4], 0.9, 0.9, 16)
  for (const s of [-1, 1]) for (const u of [-1, 1]) b.tube([0, 0, s * 2.4], [u * 9.5, -hub + 0.2, s * 5], 0.42, 0.5, 8)
  b.box(0, -hub, 0, 24, 0.5, 12)
  return {
    geometry: b.geometry(),
    material: built({
      vary: "varying float vBulb;",
      vertex: `float id=floor(kind.w*255.+.5),turn=uTime*.07; vBulb=0.; if(id>.5){ float c=cos(turn),s=sin(turn); if(id<9.){ if(id>1.5) vBulb=1.+atan(p.y,p.x)*3.+length(p.xy)*.35; p.xy=mat2(c,s,-s,c)*p.xy; n.xy=mat2(c,s,-s,c)*n.xy; } else { float a=(id-10.)/${n}.*6.28319+turn; p.xy+=vec2(cos(a),sin(a))*${(R - 0.1).toFixed(1)}; } }`,
      fragment: "if(vBulb>.5){ vec3 hue=.5+.5*cos(6.283*(vBulb*.12-uTime*.22)+vec3(0.,2.1,4.2)); s.emit=hue*hue*(.6+9.*uNight); s.alb=hue; }",
    }),
    at: [PIER.x, PIER.y + hub, PIER.wheel],
  }
}

/** A small yacht or motor boat, bow towards +z. */
export function yacht(b, len, dye, tall = false) {
  const w = len * 0.17, d = len * 0.13
  const hull = (u, v) => { const t = u, k = Math.min(1, 1.25 - Math.pow(t, 3.2) * 1.25), half = w * Math.pow(Math.max(0, k), 0.55), y = v; return [half * (0.62 + 0.38 * y), -0.35 + (d + 0.35 + t * t * len * 0.035) * y, (t - 0.45) * len] }
  b.paint("#f6f4ee", { rough: 0.25 }).sheet((u, v) => hull(1 - u, v), 18, 4).sheet((u, v) => { const [x, y, z] = hull(u, v); return [-x, y, z] }, 18, 4)
  b.paint(dye, { rough: 0.3 }).sheet((u, v) => { const [x, , z] = hull(1 - u, 0.62 + v * 0.16), y = hull(1 - u, 0.62 + v * 0.16)[1]; return [x + 0.02, y, z] }, 18, 1).sheet((u, v) => { const [x, y, z] = hull(u, 0.62 + v * 0.16); return [-x - 0.02, y, z] }, 18, 1)
  b.paint("#b98a5a", { rough: 0.6, surface: "wood" }).sheet((u, v) => { const [x, y, z] = hull(1 - v, 0.93); return [x * (u * 2 - 1), y, z] }, 2, 16)
  b.paint("#f6f4ee", { rough: 0.3 }).quad([-w * 0.995, -0.3, -0.45 * len], [-w * 0.995, d, -0.45 * len], [w * 0.995, d, -0.45 * len], [w * 0.995, -0.3, -0.45 * len])
  b.box(0, d * 0.9, len * 0.03, w * 1.15, len * 0.085, len * 0.34).paint("#16232c", { rough: 0.05, metal: 0.5 }).box(0, d * 0.9 + len * 0.028, len * 0.03, w * 1.17, len * 0.036, len * 0.345).paint("#f6f4ee", { rough: 0.3 }).box(0, d * 0.9 + len * 0.085, len * 0.0, w * 1.3, 0.09, len * 0.42)
  if (tall) b.box(0, d * 0.9 + len * 0.092, -len * 0.02, w * 0.85, len * 0.06, len * 0.17).paint("#16232c", { rough: 0.05, metal: 0.5 }).box(0, d * 0.9 + len * 0.11, len * 0.05, w * 0.87, len * 0.03, len * 0.04).paint("#d5d8da", { rough: 0.3, metal: 0.8 }).tube([0, d * 0.9 + len * 0.15, -len * 0.05], [0, d * 0.9 + len * 0.27, -len * 0.07], 0.05, 0.03, 5)
  b.paint("#fff0d2", { glow: 0.4 }).box(0, d * 0.9 + len * 0.1, -len * 0.2, 0.12, 0.12, 0.12)
}

function marina(b, boards) {
  const { x, docks, to } = MARINA, r = dice(66), dye = ["#1f4f86", "#b32018", "#1f7a6a", "#24282a", "#c98a2a"]
  b.move().paint("#8f7a62", { rough: 0.9, surface: "wood" }).box(x, -0.45, 226, 84, 0.45, 5)
  for (const dx of docks) {
    b.paint("#8f7a62", { rough: 0.9, surface: "wood" }).box(x + dx, -0.45, (228 + to) / 2, 3.2, 0.45, to - 228).paint("#5a4632", { rough: 0.95 })
    for (let z = 234; z <= to; z += 11) for (const s of [-1, 1]) b.tube([x + dx + s * 1.8, -8, z], [x + dx + s * 1.8, 1.1, z], 0.17, 0.17, 6)
    for (let z = 242; z < to - 4; z += 13) for (const s of [-1, 1]) { if (r.chance(0.2) || (dx === 0 && s === 1 && z < 250)) continue; const l = r.range(8, 14); b.move(x + dx + s * 5.4, SEA, z, r.chance(0.5) ? 0 : Math.PI); yacht(b, l, r.pick(dye), l > 11); b.move() }
  }
  // Steps down from the sand to the floating docks, and a rental hut.
  b.paint("#8f7a62", { rough: 0.9, surface: "wood" }).box(x, -0.3, 213, 6, 0.3, 24).move(x - 15, -0.1, 207).paint("#e8f1f2", { rough: 0.7 }).box(0, 0, 0, 8, 3.2, 5).paint("#2f7ea8", { rough: 0.6 }).box(0, 3.2, 0, 9.4, 0.3, 6.6).paint(...WARM).box(0, 1.2, -2.54, 5, 1.4, 0.06).move()
  boards.hang(boards.text("MARINA  BOAT & JET SKI RENTAL", { back: "#17455e", w: 768, h: 72 }), { x: x - 15, y: 3.9, z: 203.6, w: 9.2, h: 0.95, turn: Math.PI, glow: 0.9 })
}

/** Still water for the lake, the pool and the fountain. */
const pond = () =>
  material({
    name: "pond",
    vary: "varying vec4 vHue;",
    vertHead: "attribute vec4 hue;",
    vertex: "vHue=hue;",
    head: SURFACE,
    fragment: /* glsl */ `
vec2 q=P.xz; float e=.12; float h=vnoise(q*1.3+uTime*vec2(.35,.2))+.5*vnoise(q*3.1-uTime*vec2(.3,.5)); vec2 g=vec2(vnoise((q+vec2(e,0.))*1.3+uTime*vec2(.35,.2))+.5*vnoise((q+vec2(e,0.))*3.1-uTime*vec2(.3,.5)),vnoise((q+vec2(0.,e))*1.3+uTime*vec2(.35,.2))+.5*vnoise((q+vec2(0.,e))*3.1-uTime*vec2(.3,.5)))-h;
s.N=normalize(vec3(-g.x*.5,1.,-g.y*.5)); s.alb=vec3(0.); s.f0=vec3(.02); s.rough=.05; float web=pow(1.-abs(vnoise(q*1.9+uTime*.3+h)*2.-1.),6.);
s.emit=vHue.rgb*(textureLod(uIrr,vec2(.5,.95),0.).rgb+uSunCol*max(uSun.y,0.)*.6)*.3*(.8+.6*web)+vHue.rgb*vHue.a*uNight*(1.4+2.*web);
if(uReflectOn>.5&&abs(uReflectY-P.y)<.6)s.seen=vec4(mirrored(P,s.N.xz*vec2(.1,-.18)),.9);`,
  })
function water(g, y, hue, glow) {
  g.rotateX(-Math.PI / 2)
  const n = g.attributes.position.count, c = new Color(hue), a = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, glow], i * 4)
  g.setAttribute("hue", new BufferAttribute(a, 4))
  return g.translate(0, y, 0)
}
const ellipse = (rx, rz) => new ShapeGeometry(new Shape().absellipse(0, 0, rx, rz, 0, Math.PI * 2), 40)

/** Builds every landmark into the city and returns what moves or is planted around them. */
export function landmarks(walls, b, detail) {
  const boards = new Boards()
  masses.forEach((m) => raise(m, walls, b))
  clockTower(b, boards)
  museum(b, boards)
  radio(b, boards)
  bookshop(b, boards)
  const flag = school(b, boards)
  lake(b)
  villa(b, boards)
  const posters = lab(b, boards)
  const traces = detail ? new Build() : null
  circuits(b, traces || b)
  lighthouse(b, boards)
  lookout(b)
  cafe(b, boards)
  pier(b, boards)
  marina(b, boards)

  // Billboards of the projects, on legs by the freeway, on roofs downtown and along the beach road.
  const hoarding = (x, foot, z, turn, w, i) => {
    b.move(x, 0, z, turn).paint(...IRON).box(0, foot - 0.5, -0.3, w + 0.6, w / 2 + 1, 0.4)
    for (const s of [-1, 1]) b.tube([s * w * 0.3, 0, -0.5], [s * w * 0.3, foot, -0.5], 0.28, 0.28, 8)
    b.box(0, foot - 0.7, 0.9, w, 0.12, 1.4).paint(...LAMP)
    for (let k = 0; k < 4; k++) b.box((k - 1.5) * w * 0.25, foot - 0.45, 1.5, 0.5, 0.12, 0.2)
    b.move()
    boards.hang(posters[i % posters.length], { x: x + Math.sin(turn) * -0.06, y: foot + w / 4, z: z + Math.cos(turn) * -0.06, w, h: w / 2, turn, glow: 0.62 })
  }
  hoardings.forEach(([x, y, z, turn, w], i) => hoarding(x, y, z, turn, w, i))
  return { boards, wheel: wheel(), flag, traces }
}

// One flock mesh. Each bird banks around its own loop and alternates flapping and gliding.
function gulls(city) {
  const points = [], flight = [], random = dice(292)
  for (const x of [PIER.x + 48, CAFE.x, MARINA.x]) {
    for (let i = 0; i < 7; i++) {
      const path = [x + random.range(-9, 9), random.range(9, 17), random.range(248, 275), random() * 6.28]
      for (const side of [-1, 1]) {
        const nose = [0, 0.02, 0.32], tail = [0, 0, -0.31], breast = [side * 0.085, -0.06, 0.02]
        const wrist = [side * 0.36, 0.1, 0.14], back = [side * 0.38, 0.06, -0.085], tip = [side * 0.79, 0, -0.18]
        for (const v of [nose, breast, tail, nose, wrist, breast, breast, wrist, back, breast, back, tail, wrist, tip, back]) {
          points.push(...v)
          flight.push(...path)
        }
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3))
  geometry.setAttribute("flight", new BufferAttribute(new Float32Array(flight), 4))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.boundingSphere.center.set(CAFE.x, 13, 261)
  geometry.boundingSphere.radius = 225
  city.mesh(geometry, material({
    name: "gulls", side: 2, vertHead: "attribute vec4 flight;", vary: "varying float wingtip;",
    vertex: `
      float phase=flight.w, a=uTime*(.26+.04*sin(phase))+phase;
      float flap=sin(uTime*19.+phase*7.)*smoothstep(.1,.8,sin(uTime*1.6+phase));
      wingtip=smoothstep(.49,.78,abs(p.x));
      p.y+=abs(p.x)*(.12+.52*flap)+p.x*.24;
      mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
      p.xz=turn*(p.xz+vec2(32.,0.)); n.xz=turn*n.xz;
      p+=flight.xyz+vec3(0.,2.4*sin(a*2.+phase),0.);`,
    fragment: "s.alb=mix(vec3(.84,.83,.79),vec3(.025),smoothstep(.18,.5,wingtip)); s.rough=.85;",
  }), { cast: false, layer: 0 })
}

/** Water, clock hands and the flag: the parts with a material or a movement of their own. */
export function fittings(city, { flag, wheel: w, traces }) {
  if (traces) {
    const pulse = built({
      name: "data pulses",
      fragment: `
        float x=abs(P.x-${S.Projects.x.toFixed(2)})-21.;
        float t=fract((x+sin(P.y*6.)*.8)*.13-uTime*.46);
        s.emit+=s.alb*9.*smoothstep(.88,1.,t);`,
    })
    city.mesh(traces.geometry(), pulse, { cast: false, layer: 0 })
  }
  if (city.engine.cityDetail) gulls(city)
  const wet = pond()
  city.mesh(water(ellipse(LAKE.rx, LAKE.rz), G0 + 0.05, "#1c4a42", 0).translate(LAKE.x, 0, LAKE.z), wet, { cast: false, layer: 2, order: 6 })
  city.mesh(water(ellipse(6.65, 6.65), G0 + 0.62, "#2c8f9c", 0.35).translate(S.Journey.x, 0, S.Journey.z + 15), wet, { cast: false, layer: 2, order: 6 })
  city.mesh(water(new PlaneGeometry(18.4, 9), G0 + 0.36, "#28a8c4", 0.9).translate(S.About.x - 11, 0, S.About.z + 8.3), wet, { cast: false, layer: 2, order: 6 })
  const hands = [0, 1, 2, 3].flatMap((t) => [[2.1, 0.3, 0.1], [3.1, 0.2, 0.16]].map(([l, wide, z], k) => {
    const b = new Build().paint("#15171a", { rough: 0.4 }).box(0, -0.4, z, wide, l + 0.4, 0.06), mesh = new Mesh(b.geometry(), city.materials.things)
    mesh.matrixAutoUpdate = false
    mesh.layers.enable(1)
    mesh.userData = { t, k }
    city.group.add(mesh)
    return mesh
  }))
  const tz = S.Journey.z - 14, turnY = b0.clone(), spin = b0.clone()
  const setClock = (hour) => {
    for (const mesh of hands) {
      const { t, k } = mesh.userData, a = (t * Math.PI) / 2
      turnY.makeRotationY(a).setPosition(S.Journey.x + Math.sin(a) * 5.46, G0 + 50.2, tz + Math.cos(a) * 5.46)
      mesh.matrixWorld.copy(turnY.multiply(spin.makeRotationZ(-(k ? hour % 1 : (hour % 12) / 12) * Math.PI * 2)))
    }
  }
  const big = city.mesh(w.geometry, w.material)
  big.matrixWorld.makeTranslation(...w.at)
  const cloth = new PlaneGeometry(3.6, 2.2, 18, 6).translate(1.85, 0, 0)
  const banner = city.mesh(cloth, material({
    name: "flag", side: 2, vary: "varying vec2 vUv;",
    vertex: "vUv=uv; float k=uv.x; p.z+=sin(k*7.-uTime*5.)*.22*k; p.y-=k*k*.25; n=normalize(vec3(-cos(k*7.-uTime*5.)*.45*k,0.,1.));",
    fragment: "s.alb=mix(vec3(.02,.09,.3),vec3(.85,.8,.68),step(abs(vUv.y-.5),.13)+step(length((vUv-vec2(.3,.5))*vec2(1.64,1.)),.27)); s.alb=mix(s.alb,vec3(.8,.32,.05),step(length((vUv-vec2(.3,.5))*vec2(1.64,1.)),.17)); s.rough=.8; if(!gl_FrontFacing) s.N=-s.N;",
  }))
  banner.matrixWorld.makeTranslation(flag.x, flag.y, flag.z)
  return { setClock }
}
