import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three"
import Build from "../gfx/build"
import { material } from "../gfx/shared"
import { mesh, mix, smax } from "../gfx/solid"
import { outline, shell } from "./body"

// Small parts fitted to a finished body.

/** Gloss frames round a car's front and side openings, which also hide the raw edge where they were cut. */
export function frames(spec) {
  const skin = shell({ ...spec, cuts: [] }), b = new Build().paint("#060607", { rough: 0.14 }), size = 0.0085
  for (const { face, at } of spec.cuts) {
    if (face === "rear") continue
    const shape = outline(at), front = face === "front", [u0, u1, v0, v1] = [0, 0, 1, 1].map((axis, i) => (i % 2 ? Math.max : Math.min)(...at.map((p) => p[axis])) + (i % 2 ? 0.03 : -0.03))
    const f = (x, y, z) => {
      const edge = Math.abs(front ? shape(x, y) : shape(z, y)) - 0.0105
      return edge > 0.02 ? edge : smax(edge, Math.abs(skin(x, y, z)) - 0.0065, 0.004)
    }
    b.add(mesh(f, front ? [0, v0, 1.8, u1, v1, 2.34] : [0.78, v0, u0, 1.02, v1, u1], size, { mirror: true }))
  }
  return b.geometry()
}

/** Where a body ends: the z of its back at x and y, before anything was cut out of it. */
const backOf = (spec) => {
  const skin = shell({ ...spec, cuts: [] })
  return (x, y) => {
    let out = -2.8, inside = -1.4
    for (let i = 0; i < 13; i++) { const z = (out + inside) / 2; if (skin(Math.abs(x), y, z) > 0) out = z; else inside = z }
    return out
  }
}

/** A polished exhaust that ends at `z`. */
function tip(b, x, y, z, r) {
  const round = (at, z0, z1, r0, r1) => b.sheet((u, v) => [at + Math.cos(u * 6.2832) * mix(r0, r1, v), y + Math.sin(u * 6.2832) * mix(r0, r1, v), mix(z0, z1, v)], 26, 1)
  b.paint("#c4c6ca", { rough: 0.2, metal: 1 }).tube([x, y, z + 0.24], [x, y, z], r, r, 26, false)
  round(x, z, z, r * 0.82, r)
  b.paint("#171310", { rough: 0.6, metal: 0.6 })
  round(x, z + 0.16, z, r * 0.82, r * 0.82)
  b.paint("#020202", { rough: 1 })
  round(x, z + 0.16, z + 0.16, 0, r * 0.82)
}

/** Upright fins under the bumper, given as a side view of [metres back, height] from the top front corner, and the blade that joins them. */
const fins = (b, at, outline) => {
  const [, [z0, y0], [z1, y1]] = outline
  b.paint("#1a1b1e", { rough: 0.36 })
  for (const x of at) b.move(x, 0, 0, Math.PI / 2).slab(outline, 0.012)
  b.move().box(0, (y0 + y1) / 2 - 0.012, -(z0 + z1) / 2, Math.max(...at) * 2 + 0.012, 0.014, z1 - z0)
}

/** A narrow gloss edge along [x, y] corners on the back, mirrored. It covers the raw rim of an opening. */
function edge(b, back, points, wide = 0.011) {
  b.paint("#08080a", { rough: 0.22 })
  for (const side of [1, -1])
    for (let k = 1; k < points.length; k++) {
      const [p, q] = side > 0 ? [points[k], points[k - 1]] : [points[k - 1], points[k]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (Math.abs(q[1] - p[1]) / l) * wide, ny = (Math.abs(q[0] - p[0]) / l) * wide
      const tilt = Math.sign((q[1] - p[1]) * (q[0] - p[0])) || 1
      b.sheet((u, v) => { const x = mix(p[0], q[0], u) - nx * (v * 2 - 1) * tilt, y = mix(p[1], q[1], u) + ny * (v * 2 - 1); return [x * side, y, back(x * side, y) - 0.005] }, Math.ceil(l / 0.05), 1)
    }
}

const TAILS = {
  gt(b, back) {
    // The lower edge of the bumper is a gloss lip over the opening, and every recess gets a clean rim.
    const lip = (x) => (x < 0.6 ? 0.366 : 0.366 - (x - 0.6) * 0.71), line = (x) => (x < 0.62 ? 0.425 : 0.425 + (x - 0.62) * 0.5)
    const panel = (x0, x1, low, high, n) => b.sheet((u, v) => { const x = mix(x1, x0, u), a = Math.abs(x), y = mix(low(a), high(a), v); return [x, y, back(x, y) - 0.006] }, n, 4)
    b.paint("#0a0a0c", { rough: 0.2 })
    panel(-0.74, 0.74, lip, line, 48)
    edge(b, back, [[0, 0.77], [0.72, 0.762], [0.9, 0.737]])
    edge(b, back, [[0, 0.842], [0.7, 0.842], [0.9, 0.793]])
    edge(b, back, [[0.735, 0.29], [0.715, 0.18]])
    edge(b, back, [[0, 0.62], [0.27, 0.62], [0.24, 0.475], [0, 0.475]], 0.008)
    edge(b, back, [[0.905, 0.595], [0.8, 0.58], [0.85, 0.36], [0.89, 0.345]], 0.009)
    fins(b, [0, 0.13, -0.13, 0.26, -0.26, 0.39, -0.39], [[1.9, 0.37], [1.86, 0.205], [2.07, 0.19], [2.15, 0.362]])
    for (const x of [0.505, 0.62, -0.505, -0.62]) tip(b, x, 0.262, back(x, 0.27) - 0.035, 0.05)
    b.paint("#7c0c08", { rough: 0.1, glow: 0.06 })
    for (const [x0, x1] of [[0.765, 0.85], [-0.85, -0.765]]) panel(x0, x1, () => 0.262, () => 0.29, 6)
  },
  wedge(b, back) {
    edge(b, back, [[0, 0.8], [0.62, 0.8], [0.86, 0.742]])
    edge(b, back, [[0, 0.6], [0.7, 0.6], [0.885, 0.66]])
    edge(b, back, [[0, 0.4], [0.66, 0.4], [0.8, 0.28], [0.775, 0.18]], 0.013)
    fins(b, [0.08, -0.08, 0.24, -0.24, 0.4, -0.4, 0.56, -0.56], [[1.9, 0.4], [1.84, 0.2], [2.1, 0.18], [2.18, 0.39]])
    for (const x of [0.125, -0.125]) tip(b, x, 0.522, -2.225, 0.066)
    b.paint("#0a0a0c", { rough: 0.3 }).box(0, 0.255, -2.09, 0.1, 0.1, 0.1).paint("#a01008", { rough: 0.1, glow: 0.3 }).box(0, 0.27, -2.12, 0.07, 0.07, 0.06)
  },
  muscle(b, back) {
    edge(b, back, [[0.24, 0.88], [0.89, 0.88]])
    edge(b, back, [[0.24, 0.7], [0.89, 0.7]])
    edge(b, back, [[0, 0.36], [0.62, 0.36], [0.74, 0.27], [0.72, 0.2]], 0.013)
    fins(b, [0, 0.13, -0.13, 0.26, -0.26], [[2.1, 0.37], [2.05, 0.23], [2.22, 0.215], [2.29, 0.36]])
    for (const x of [0.575, 0.45, -0.45, -0.575]) tip(b, x, 0.275, -2.31, 0.052)
  },
  rover(b) {
    b.paint("#0c0c0d", { rough: 0.5 }).box(0, 0.36, -2.2, 0.09, 0.09, 0.2).tube([0, 0.45, -2.27], [0, 0.49, -2.27], 0.022, 0.026, 12) // tow hook
    b.paint("#8a1008", { rough: 0.12, glow: 0.06 })
    for (const x of [0.68, -0.68]) b.box(x, 0.545, -2.205, 0.16, 0.035, 0.012)
  },
}
/** Fins, exhausts and edges that finish the back of a body. */
export function tail(spec) {
  const b = new Build()
  TAILS[spec.name](b, backOf(spec))
  return b.geometry()
}

/** The number plate and the name on the boot: heights, and for the name its ends. A plate on a bumper also says how far back that is. */
const SIGNS = { gt: [0.548, 0, 0.678, -0.42, 0.42], wedge: [0.7, 0, 0.868, -0.36, 0.36], muscle: [0.56, 0, 0.79, -0.26, 0.26], rover: [0.56, -2.202, 0.79, -0.69, -0.4] }
const SPLIT = 150 / 256 // the plate takes the upper part of the picture
export function signs(spec) {
  const [y, hung, name, x0, x1] = SIGNS[spec.name], back = backOf(spec), pos = [], uv = [], index = [], cut = shell(spec)
  let z = hung
  if (!z) for (z = -spec.bounds[0]; cut(0, y, z) > 0; ) z += 0.002
  const strip = (a, b, low, high, v0, v1, n, at) => {
    for (let i = 0; i <= n; i++) {
      const x = mix(b, a, i / n), k = pos.length / 3
      pos.push(x, low, at(x, low), x, high, at(x, high))
      uv.push(i / n, v0, i / n, v1)
      if (i) index.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  strip(-0.185, 0.185, y - 0.054, y + 0.054, 1 - SPLIT, 1, 1, () => z - 0.006)
  strip(x0, x1, name - 0.034, name + 0.034, 0, 1 - SPLIT, 24, (x, h) => back(x, h) - 0.007)
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.map((_, i) => (i % 3 === 2 ? -1 : 0))), 3))
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}

const painted = {}
/** Paints both for one car: whose it is, and what it is called. */
export function signLook(owner, name) {
  const map = (painted[owner + name] ??= (() => {
    const c = document.createElement("canvas"), g = c.getContext("2d")
    c.width = 512
    c.height = 256
    g.fillStyle = "#f1eee4"
    g.fillRect(0, 0, 512, 150)
    g.strokeStyle = g.fillStyle = "#1c3a7a"
    g.lineWidth = 6
    g.beginPath()
    g.roundRect(9, 9, 494, 132, 16)
    g.stroke()
    g.textAlign = "center"
    g.textBaseline = "alphabetic"
    g.font = "600 25px Inter, Arial, sans-serif"
    g.fillText("PACIFICA BAY", 256, 40)
    g.fillStyle = "#17233f"
    g.font = "800 98px Inter, Arial, sans-serif"
    g.fillText(owner, 256, 127, 440)
    g.fillStyle = "#000"
    g.fillRect(0, 150, 512, 106)
    g.fillStyle = "#fff"
    g.font = "900 88px Inter, Arial, sans-serif"
    // Wide apart, the way makers set a name across the boot.
    ;[...name].forEach((letter, i, all) => g.fillText(letter, 32 + (448 * (i + 0.5)) / all.length, 232))
    return Object.assign(new CanvasTexture(c), { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
  })())
  return material({
    name: "signs", vary: "varying vec2 vAt;", vertex: "vAt=uv;", head: "uniform sampler2D tSigns;", uniforms: { tSigns: { value: map } },
    // A fixed limit would drop thin strokes from afar. A changing one shows them in some frames, which add up to the right shade.
    fragment: `vec3 t=texture2D(tSigns,vAt,-1.).rgb; float v=(vAt.y-${(1 - SPLIT).toFixed(4)})/${SPLIT.toFixed(4)};
if(v<0.){ if(v>-.06||t.r<.15+.7*ign(gl_FragCoord.xy)) discard; s.alb=vec3(.82); s.metal=1.; s.rough=.2; }
else { vec2 e=abs(vec2(vAt.x,v)-.5)*vec2(3.42,1.)-vec2(1.71,.5)+.11; if(length(max(e,0.))>.11) discard; s.alb=t*t*.82; s.rough=.34; s.emit=s.alb*uTail*.2; }`,
  })
}
