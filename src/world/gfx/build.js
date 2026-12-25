import { Box3, BufferAttribute, BufferGeometry, Color, Matrix4, Sphere, Vector3 } from "three"
import { material } from "./shared"
import { LAYER, SURFACE } from "./surfaces"

const v = new Vector3(), n = new Vector3(), colour = new Color()

/**
 * Collects simple shapes into one mesh. Each point carries its colour, roughness, metalness, glow and
 * surface texture, so a whole street of different objects draws with one material.
 */
export default class Build {
  constructor() {
    this.pos = []
    this.nor = []
    this.tone = []
    this.kind = []
    this.index = []
    this.matrix = new Matrix4()
    this.paint("#808080")
  }

  /** Sets the look of everything added next. `glow` lights up at night; above 0.5 it glows by day too. */
  paint(color, { rough = 0.7, metal = 0, glow = 0, surface } = {}) {
    colour.set(color)
    this.look = [Math.sqrt(colour.r) * 255, Math.sqrt(colour.g) * 255, Math.sqrt(colour.b) * 255, rough * 255, metal * 255, glow * 255, surface ? LAYER[surface] + 1 : 0, 0]
    return this
  }

  at(matrix) {
    this.matrix.copy(matrix)
    return this
  }

  move(x = 0, y = 0, z = 0, turn = 0) {
    this.matrix.makeRotationY(turn).setPosition(x, y, z)
    return this
  }

  point(x, y, z, a, b, c) {
    v.set(x, y, z).applyMatrix4(this.matrix)
    n.set(a, b, c).transformDirection(this.matrix)
    this.pos.push(v.x, v.y, v.z)
    this.nor.push(n.x, n.y, n.z)
    this.tone.push(this.look[0], this.look[1], this.look[2], this.look[3])
    this.kind.push(this.look[4], this.look[5], this.look[6], this.look[7])
    return this.pos.length / 3 - 1
  }

  /** A flat four-cornered face, corners given counter-clockwise from outside. */
  quad(a, b, c, d) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]
    let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx
    const l = Math.hypot(x, y, z) || 1
    ;(x /= l), (y /= l), (z /= l)
    const i = this.point(...a, x, y, z)
    this.point(...b, x, y, z)
    this.point(...c, x, y, z)
    this.point(...d, x, y, z)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    return this
  }

  /** A box around (x, y, z), `y` being its foot. `skip` names faces nobody sees: "b" bottom, "t" top. */
  box(x, y, z, w, h, d, skip = "") {
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2
    this.quad([a, y, g], [b, y, g], [b, e, g], [a, e, g])
    this.quad([b, y, f], [a, y, f], [a, e, f], [b, e, f])
    this.quad([b, y, g], [b, y, f], [b, e, f], [b, e, g])
    this.quad([a, y, f], [a, y, g], [a, e, g], [a, e, f])
    if (!skip.includes("t")) this.quad([a, e, g], [b, e, g], [b, e, f], [a, e, f])
    if (!skip.includes("b")) this.quad([a, y, f], [b, y, f], [b, y, g], [a, y, g])
    return this
  }

  /** A tube between two points. Open ends unless `caps`. */
  tube(from, to, ra, rb = ra, sides = 8, caps = true) {
    const axis = new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize()
    const u = new Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0).cross(axis).normalize(), w = axis.clone().cross(u)
    const start = this.pos.length / 3
    for (let i = 0; i <= sides; i++) {
      const t = (i / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = u.x * c + w.x * s, y = u.y * c + w.y * s, z = u.z * c + w.z * s
      this.point(from[0] + x * ra, from[1] + y * ra, from[2] + z * ra, x, y, z)
      this.point(to[0] + x * rb, to[1] + y * rb, to[2] + z * rb, x, y, z)
      if (i < sides) this.index.push(start + i * 2, start + i * 2 + 2, start + i * 2 + 1, start + i * 2 + 1, start + i * 2 + 2, start + i * 2 + 3)
    }
    if (caps)
      for (const [p, r, k] of [[from, ra, -1], [to, rb, 1]]) {
        if (r < 1e-4) continue
        const c = this.point(...p, axis.x * k, axis.y * k, axis.z * k)
        for (let i = 0; i <= sides; i++) {
          const t = (i / sides) * Math.PI * 2 * k, a = Math.cos(t) * r, s = Math.sin(t) * r
          this.point(p[0] + u.x * a + w.x * s, p[1] + u.y * a + w.y * s, p[2] + u.z * a + w.z * s, axis.x * k, axis.y * k, axis.z * k)
          if (i) this.index.push(c, c + i, c + i + 1)
        }
      }
    return this
  }

  /** Spins a profile of [radius, height] points around the y axis. */
  lathe(profile, sides = 16, smooth = true) {
    const rows = profile.map((p, i) => {
      const a = profile[Math.max(i - 1, 0)], b = profile[Math.min(i + 1, profile.length - 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1
      return [p[0], p[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    })
    for (let k = 0; k < profile.length - 1; k++) {
      const [a, b] = [rows[k], rows[k + 1]], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1, flat = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], start = this.pos.length / 3
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t)
        for (const p of [a, b]) {
          const [x, y] = smooth ? [p[2], p[3]] : flat
          this.point(p[0] * c, p[1], p[0] * s, x * c, y, x * s)
        }
        if (i < sides) this.index.push(start + i * 2, start + i * 2 + 1, start + i * 2 + 2, start + i * 2 + 1, start + i * 2 + 3, start + i * 2 + 2)
      }
    }
    return this
  }

  /** A curved sheet through `f(u, v)` for u, v in 0..1. Shading follows the curve. */
  sheet(f, nu, nv, look) {
    const start = this.pos.length / 3, e = 1e-3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        // Slopes are read just inside the edge: the tip of a dome or the middle of a disc has none of its own.
        const u = i / nu, w = j / nv, p = f(u, w), s = Math.min(1 - e, Math.max(e, u)), t = Math.min(1 - e, Math.max(e, w))
        const a = f(s + e, t), b = f(s - e, t), c = f(s, t + e), d = f(s, t - e)
        const ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = c[0] - d[0], by = c[1] - d[1], bz = c[2] - d[2]
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1
        look?.(u, w)
        this.point(...p, x / l, y / l, z / l)
        if (i && j) { const q = start + j * (nu + 1) + i, r = q - nu - 1; this.index.push(r - 1, r, q, r - 1, q, q - 1) }
      }
    return this
  }

  /** Pushes a flat outline ([x, y] points, counter-clockwise) out along z by `depth`, centred on 0. */
  slab(outline, depth) {
    const h = depth / 2, n = outline.length, c = outline.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0])
    for (const side of [1, -1]) {
      const mid = this.point(c[0], c[1], h * side, 0, 0, side), first = mid + 1
      outline.forEach(([x, y]) => this.point(x, y, h * side, 0, 0, side))
      outline.forEach((_, i) => { const a = first + i, b = first + ((i + 1) % n); this.index.push(mid, ...(side > 0 ? [a, b] : [b, a])) })
    }
    outline.forEach((p, i) => { const q = outline[(i + 1) % n]; this.quad([p[0], p[1], h], [p[0], p[1], -h], [q[0], q[1], -h], [q[0], q[1], h]) })
    return this
  }

  /** Adds a mesh made elsewhere, such as one from solid.js. `look(x, y, z)` may repaint points one by one. */
  add({ pos, nor, index }, look) {
    const start = this.pos.length / 3
    for (let i = 0; i < pos.length; i += 3) {
      look?.(pos[i], pos[i + 1], pos[i + 2], nor[i], nor[i + 1], nor[i + 2])
      this.point(pos[i], pos[i + 1], pos[i + 2], nor[i], nor[i + 1], nor[i + 2])
    }
    for (const i of index) this.index.push(i + start)
    return this
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute("normal", new BufferAttribute(Int8Array.from(this.nor, (x) => Math.round(x * 127)), 3, true))
    g.setAttribute("tone", new BufferAttribute(Uint8Array.from(this.tone, Math.round), 4, true))
    g.setAttribute("kind", new BufferAttribute(Uint8Array.from(this.kind, Math.round), 4, true))
    g.setIndex(new BufferAttribute(this.pos.length > 65535 * 3 ? new Uint32Array(this.index) : new Uint16Array(this.index), 1))
    g.computeBoundingSphere()
    return g
  }
}

/** Cuts a wide shape into squares of `size` metres that can be skipped one by one when they are out of the picture. The points stay shared. */
export function tiles(g, size) {
  const { array } = g.index, at = g.attributes.position, squares = new Map()
  for (let i = 0; i < array.length; i += 3) {
    const a = array[i], b = array[i + 1], c = array[i + 2]
    const key = `${Math.floor((at.getX(a) + at.getX(b) + at.getX(c)) / 3 / size)},${Math.floor((at.getZ(a) + at.getZ(b) + at.getZ(c)) / 3 / size)}`
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push(a, b, c)
  }
  return [...squares.values()].map((index) => {
    const part = new BufferGeometry(), box = new Box3()
    for (const name in g.attributes) part.setAttribute(name, g.attributes[name])
    part.setIndex(new BufferAttribute(array.constructor.from(index), 1))
    for (const i of index) box.expandByPoint(v.fromBufferAttribute(at, i))
    part.boundingSphere = box.getBoundingSphere(new Sphere())
    return part
  })
}

/** The one material every built object shares. Extra GLSL can be added for moving parts. */
export const built = ({ vary = "", vertHead = "", vertex = "", head = "", fragment = "", ...options } = {}) =>
  material({
    name: "built",
    vary: `varying vec4 vTone; varying vec4 vKind; ${vary}`,
    vertHead: `attribute vec4 tone; attribute vec4 kind; ${vertHead}`,
    vertex: `vTone=tone; vKind=kind; ${vertex}`,
    fragment: /* glsl */ `
s.alb=vTone.rgb*vTone.rgb; s.rough=vTone.a; s.metal=vKind.x;
if(vKind.z>.002&&uLite<.5){ vec2 m; vec3 T,B; faces(P,s.N,m,T,B); vec3 tint=s.alb*2.; float r=s.rough; surface(s,floor(vKind.z*255.+.5)-1.,m,T,B,tint,1.); s.rough=clamp(s.rough*r*1.3,.05,1.); }
s.emit=s.alb*(vKind.y>.5?(vKind.y-.5)*24.*(.25+.75*uNight):vKind.y*24.*uNight);
${fragment}`,
    head: `${SURFACE} ${head}`,
    ...options,
  })
