import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter } from "three"
import { material } from "../gfx/shared"
import { depthMaterial } from "../gfx/shadows"
import { SURFACE } from "../gfx/surfaces"
import { dice } from "./plan"

/** Left half: a spray of leaves. Right half: one side of a palm frond. */
function leafSheet() {
  const c = document.createElement("canvas")
  c.width = 1024
  c.height = 512
  const g = c.getContext("2d"), r = dice(77)
  g.clearRect(0, 0, 1024, 512)
  const leaf = (x, y, a, l, w, tone) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = `rgb(${74 * tone + 24},${98 * tone + 26},${40 * tone + 12})`
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(l * 0.45, -w, l, 0)
    g.quadraticCurveTo(l * 0.45, w, 0, 0)
    g.fill()
    g.strokeStyle = `rgba(${150 * tone},${180 * tone},${80 * tone},.5)`
    g.lineWidth = 1.4
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(l * 0.95, 0)
    g.stroke()
    g.restore()
  }
  g.strokeStyle = "#4a3a28"
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + r.range(-0.2, 0.2), l = r.range(130, 200)
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(256, 256)
    g.lineTo(256 + Math.cos(a) * l, 256 + Math.sin(a) * l)
    g.stroke()
    for (let i = 0; i < 46; i++) {
      const t = r.range(0.15, 1), b = a + (r() < 0.5 ? 1 : -1) * r.range(0.3, 1.2)
      leaf(256 + Math.cos(a) * l * t, 256 + Math.sin(a) * l * t, b, r.range(24, 42), r.range(7, 11.5), r.range(0.5, 1.15))
    }
  }
  // The frond's spine runs along the bottom edge; leaflets hang off it.
  g.fillStyle = "#6f7a35"
  g.fillRect(512, 498, 512, 14)
  for (let i = 0; i < 58; i++) {
    const t = i / 58, x = 514 + t * 500, l = 480 * Math.sin(Math.min(1, t * 1.7 + 0.25) * Math.PI * 0.5) * (1 - t * t * 0.7)
    leaf(x, 503, -Math.PI / 2 + 0.5 + t * 0.35 + r.range(-0.05, 0.05), Math.min(l, (1016 - x) / 0.5 + 30), 6.4, r.range(0.5, 1.05))
  }
  const t = new CanvasTexture(c)
  Object.assign(t, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4, flipY: false, premultiplyAlpha: false })
  return t
}

class Plant {
  constructor() {
    this.pos = []
    this.nor = []
    this.uv = []
    this.bend = []
    this.index = []
  }
  /** `sway` is how much wind moves the point; `kind` 0 is bark, 1 is leaf. */
  point(p, n, u, v, sway, kind) {
    this.pos.push(...p)
    this.nor.push(...n)
    this.uv.push(u, v)
    this.bend.push(sway, kind)
    return this.pos.length / 3 - 1
  }
  limb(path, radii, sides = 7) {
    let last = null
    path.forEach((p, i) => {
      const row = []
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
        row.push(this.point([p[0] + c * radii[i], p[1], p[2] + s * radii[i]], [c, 0, s], (k / sides) * 1.2, p[1], (p[1] / 14) ** 2 * 0.5, 0))
      }
      if (last) for (let k = 0; k < sides; k++) this.index.push(last[k], row[k], last[k + 1], last[k + 1], row[k], row[k + 1])
      last = row
    })
  }
  geometry() {
    const g = new BufferGeometry()
    for (const [name, data, n] of [["position", this.pos, 3], ["normal", this.nor, 3], ["uv", this.uv, 2], ["bend", this.bend, 2]]) g.setAttribute(name, new BufferAttribute(new Float32Array(data), n))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }

/** A street tree: trunk, a few boughs and a crown made of leafy sprays that face outwards. */
export function tree(seed, { height = 8, crown = 3, sprays = 84, simple = false } = {}) {
  const r = dice(seed), p = new Plant(), fork = height * 0.42, top = height - crown * 0.85
  p.limb([[0, 0, 0], [0.03, 0.4, 0], [r.range(-0.1, 0.1), fork, r.range(-0.1, 0.1)]], [0.2, 0.14, 0.11], simple ? 5 : 8)
  if (!simple)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.28 + r.range(-0.4, 0.4), l = crown * r.range(0.45, 0.75)
      p.limb([[0, fork, 0], [Math.cos(a) * l * 0.45, fork + crown * 0.35, Math.sin(a) * l * 0.45], [Math.cos(a) * l, fork + crown * r.range(0.7, 1.1), Math.sin(a) * l]], [0.08, 0.055, 0.025], 5)
    }
  const lobes = Array.from({ length: 5 }, (_, i) => { const a = i * 2.4; return [Math.cos(a) * crown * 0.42, top + r.range(-0.3, 0.45) * crown, Math.sin(a) * crown * 0.42, crown * r.range(0.5, 0.68)] })
  for (let i = 0; i < sprays; i++) {
    const [lx, ly, lz, lr] = lobes[i % lobes.length], y = r.range(-0.75, 1), a = r() * 6.283, s = Math.sqrt(1 - y * y * 0.98), d = [Math.cos(a) * s, y, Math.sin(a) * s], q = lr * r.range(0.62, 1.02)
    const c = [lx + d[0] * q, ly + d[1] * q * 0.86, lz + d[2] * q], out = unit([c[0] * 0.9, (c[1] - top) * 0.9 + 0.25 * crown, c[2] * 0.9])
    const face = unit([d[0] + r.range(-0.7, 0.7), d[1] + r.range(-0.4, 0.9), d[2] + r.range(-0.7, 0.7)]), u = unit(cross(face, [0.13, 1, 0.07])), v = cross(face, u), k = r.range(0.62, 0.95) * (simple ? 1.7 : 1) * (crown / 3)
    const at = (m, n) => [c[0] + (u[0] * m + v[0] * n) * k, c[1] + (u[1] * m + v[1] * n) * k, c[2] + (u[2] * m + v[2] * n) * k]
    const sway = 0.35 + q / crown, first = p.point(at(-1, -1), out, 0, 0, sway, 1)
    p.point(at(1, -1), out, 0.5, 0, sway, 1)
    p.point(at(1, 1), out, 0.5, 1, sway, 1)
    p.point(at(-1, 1), out, 0, 1, sway, 1)
    p.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  return p.geometry()
}

/** A tall fan of arching fronds on a slightly leaning trunk. */
export function palm(seed, { height = 10, fronds = 17, simple = false } = {}) {
  const r = dice(seed), p = new Plant(), lean = r.range(0.2, 0.9), dir = r() * 6.28, path = [], radii = []
  for (let i = 0; i <= (simple ? 3 : 8); i++) {
    const t = i / (simple ? 3 : 8)
    path.push([Math.cos(dir) * lean * t * t, height * t, Math.sin(dir) * lean * t * t])
    radii.push(0.21 - 0.09 * Math.min(1, t * 1.8) + 0.05 * Math.max(0, t - 0.9) * 10)
  }
  p.limb(path, radii, simple ? 5 : 8)
  const [tx, ty, tz] = path.at(-1), steps = simple ? 3 : 6
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.399 + r.range(-0.15, 0.15), up = 1.15 - (i / fronds) * 1.75, l = r.range(2.7, 3.4), c = Math.cos(a), s = Math.sin(a), side = [-s, 0, c]
    const spine = Array.from({ length: steps + 1 }, (_, k) => { const t = k / steps, e = up - t * t * 1.5 - t * 0.35; return { t, e } })
    let x = 0.1, y = 0
    const pts = spine.map(({ t, e }, k) => { if (k) { x += Math.cos(e) * (l / steps); y += Math.sin(e) * (l / steps) } return { x, y, t, e } })
    for (const w of [1, -1]) {
      let last = null
      pts.forEach(({ x: d, y: h, t, e }) => {
        const o = [tx + c * d, ty + h, tz + s * d], wide = 0.72 * w, drop = -0.42
        const n = unit([-c * Math.sin(e) - side[0] * w * 0.5, Math.cos(e) + 0.2, -s * Math.sin(e) - side[2] * w * 0.5])
        const sway = 0.5 + t * 1.6
        const row = [p.point(o, n, 0.5 + t * 0.5, 0.985, sway, 1), p.point([o[0] + side[0] * wide, o[1] + drop * (0.4 + t * 0.6), o[2] + side[2] * wide], n, 0.5 + t * 0.5, 0.02, sway * 1.2, 1)]
        if (last) p.index.push(last[0], last[1], row[0], row[0], last[1], row[1])
        last = row
      })
    }
  }
  return p.geometry()
}

const WIND = `{ vec3 o=vec3(world[3][0],0.,world[3][2]); float g=sin(uTime*.9+o.x*.05+o.z*.07)*.5+sin(uTime*2.3+o.x*.31+p.x*1.7)*.28+sin(uTime*5.1+p.z*3.1+p.y*2.)*.09; p.xz+=vec2(.075,.045)*g*bend.x; p.y+=.03*g*bend.x*bend.y; }`

export function plants() {
  const leaves = { value: leafSheet() }, vertHead = "attribute vec2 bend;"
  return {
    look: material({
      name: "plant",
      side: DoubleSide,
      uniforms: { tLeaf: leaves },
      vary: "varying vec2 vUv; varying float vLeaf; varying float vHue;",
      vertHead,
      vertex: `vUv=uv; vLeaf=bend.y; vHue=fract(world[3][0]*.137+world[3][2]*.071); ${WIND}`,
      head: `${SURFACE} uniform sampler2D tLeaf;`,
      fragment: /* glsl */ `
if(vLeaf>.5){ vec4 k=texture(tLeaf,vUv); float edge=fwidth(k.a)*.8+.02; if(k.a<.42) discard; k.rgb/=max(k.a,.4);
  s.alb=k.rgb*k.rgb*mix(vec3(.8,.86,.66),vec3(1.12,.95,.62),vHue); s.rough=.55; s.f0=vec3(.035); if(!gl_FrontFacing) s.N=normalize(s.N+vec3(0.,-.15,0.)); s.ao=.8+edge*0.; }
else { surface(s,11.,vUv,normalize(cross(vec3(0,1,0),s.N)),vec3(0,1,0),vec3(1.15,1.1,1.),1.); }`,
      // Sunlight shines through leaves from behind.
      after: "if(vLeaf>.5){ float back=max(dot(-s.N,uSun),0.)*.6+.4*pow(max(dot(-V,uSun),0.),3.); col+=s.alb*vec3(1.2,1.2,.5)*back*uSunCol*.2*sunShadow(P+uSun*.35,s.N); }",
    }),
    shade: depthMaterial({ side: DoubleSide, uniforms: { tLeaf: leaves }, vary: "varying vec2 vUv; varying float vLeaf;", vertHead, vertex: `vUv=uv; vLeaf=bend.y; ${WIND}`, head: "uniform sampler2D tLeaf;", cut: "if(vLeaf>.5&&texture2D(tLeaf,vUv).a<.4) discard;" }),
  }
}
