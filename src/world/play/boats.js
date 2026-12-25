import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Euler, Matrix4, Mesh } from "three"
import Build, { built } from "../gfx/build"
import { unlit } from "../gfx/shared"
import { ball, box, limb, mesh, smax, smin, smooth } from "../gfx/solid"
import { SEA } from "../city/land"
import { MARINA } from "../city/places"

// The marina's two rentals. Both point along +z and float with their waterline at y = 0.

const plan = (t, w, sharp) => w * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t), sharp)), 0.62)
/** A V-shaped hull: narrow at the keel, flared at the rail, pointed at the bow. */
const hull = (x, y, z, { w, back, front, keel, rail, rise, sharp = 3 }) => {
  const t = (z - back) / (front - back), top = rail + rise * t * t, foot = keel + (top - keel) * 0.92 * Math.pow(Math.max(0, t), 5)
  const half = plan(t, w, sharp) * (0.3 + 0.7 * smooth(foot, foot + (top - foot) * 0.75, y))
  return smax(smax(Math.abs(x) - half, y - top, 0.05), smax(foot - y, back - z, 0.04), 0.06)
}

function runabout(dye) {
  const body = (x, y, z) => {
    let d = hull(x, y, z, { w: 1.12, back: -3.1, front: 3.9, keel: -0.42, rail: 0.62, rise: 0.36 })
    d = smax(d, -box(x, y - 0.9, z + 0.75, 0.86, 0.78, 1.75, 0.16), 0.05) // cockpit
    return smin(d, box(x, y - 0.36, z + 2.55, 0.8, 0.3, 0.42, 0.12), 0.06) // engine cover
  }
  const m = mesh(body, [0, -0.5, -3.3, 1.25, 1.15, 4.05], 0.045, { mirror: true, slack: 3 }), b = new Build()
  b.add(m, (x, y, z, _a, ny) => {
    const t = (z + 3.1) / 7, rail = 0.62 + 0.36 * t * t, inside = Math.abs(x) < 0.9 && z < 1.05 && z > -2.55 && y < rail - 0.04 && ny > -0.3
    if (inside) b.paint("#d9d2c4", { rough: 0.7 })
    else if (ny > 0.75 && y > 0.5) b.paint("#7a4a26", { rough: 0.24, surface: "wood" })
    else if (y > rail - 0.34) b.paint("#f3f1ea", { rough: 0.12 })
    else if (y > -0.05) b.paint(dye, { rough: 0.1 })
    else b.paint("#14181d", { rough: 0.5 })
  })
  b.paint("#a8c4cc", { rough: 0.03, metal: 0.65 })
  for (const s of [1, -1]) b.quad(...(s > 0 ? [[0, 0.74, 1.22], [0.84, 0.7, 0.72], [0.74, 1.2, 0.42], [0, 1.26, 0.9]] : [[-0.84, 0.7, 0.72], [0, 0.74, 1.22], [0, 1.26, 0.9], [-0.74, 1.2, 0.42]]))
  b.paint("#c9ced2", { rough: 0.15, metal: 1 }).tube([-0.75, 1.21, 0.42], [0, 1.27, 0.9], 0.018).tube([0, 1.27, 0.9], [0.75, 1.21, 0.42], 0.018).tube([0, 1.0, 3.3], [0, 1.12, 3.62], 0.02).tube([-1.02, 0.72, -2.9], [-0.86, 0.72, -3.05], 0.03).tube([1.02, 0.72, -2.9], [0.86, 0.72, -3.05], 0.03)
  b.paint("#9c4a2c", { rough: 0.55 })
  for (const x of [-0.42, 0.42]) b.add(mesh((a, c, d) => smin(box(a - x, c - 0.42, d + 0.42, 0.3, 0.1, 0.3, 0.08), box(a - x, c - 0.72, d + 0.72, 0.3, 0.34, 0.09, 0.08), 0.08), [x - 0.4, 0.28, -0.9, x + 0.4, 1.12, 0], 0.045))
  b.add(mesh((a, c, d) => box(a, c - 0.5, d + 1.95, 0.74, 0.16, 0.26, 0.09), [-0.8, 0.3, -2.3, 0.8, 0.7, -1.6], 0.05))
  b.paint("#17191c", { rough: 0.4 }).tube([-0.42, 0.72, 0.42], [-0.42, 0.84, 0.18], 0.03).move(-0.42, 0.86, 0.14).at(new Matrix4().makeRotationX(-1.1).setPosition(-0.42, 0.86, 0.14)).lathe([[0.15, -0.015], [0.18, 0], [0.15, 0.015], [0.13, 0], [0.15, -0.015]], 18).move()
  return b.geometry()
}

function jetski(dye) {
  const m = mesh((x, y, z) => {
    let d = hull(x, y, z, { w: 0.6, back: -1.45, front: 1.75, keel: -0.3, rail: 0.34, rise: 0.12, sharp: 2.4 })
    d = smax(d, -box(Math.abs(x) - 0.44, y - 0.42, z + 0.45, 0.13, 0.2, 1.1, 0.05), 0.05) // footwells
    d = smin(d, limb(x, y, z, 0, 0.4, 1.15, 0, 0.66, 0.42, 0.24, 0.27), 0.18)
    return smin(d, limb(x, y, z, 0, 0.62, 0.25, 0, 0.6, -1.15, 0.2, 0.21), 0.12)
  }, [0, -0.36, -1.6, 0.7, 1.05, 1.9], 0.034, { mirror: true, slack: 3 }), b = new Build()
  b.add(m, (x, y, z, nx, ny) => {
    if (z < 0.36 && z > -1.42 && y > 0.6 && Math.abs(x) < 0.25) b.paint("#1a1c20", { rough: 0.7 })
    else if (ny > 0.8 && y < 0.4 && Math.abs(x) > 0.3 && z < 0.7) b.paint("#23262b", { rough: 0.9 })
    else if (y < 0.02) b.paint("#e9ebec", { rough: 0.15 })
    else if (y > 0.3 && y < 0.36 + 0.16 * z && Math.abs(nx) > 0.4) b.paint("#17191c", { rough: 0.3 })
    else b.paint(dye, { rough: 0.08 })
  })
  b.paint("#17191c", { rough: 0.45 }).tube([0, 0.86, 0.5], [0, 1.02, 0.34], 0.045).tube([-0.36, 1.04, 0.22], [0.36, 1.04, 0.22], 0.022).paint("#0e2230", { rough: 0.05, metal: 0.6 }).quad([-0.2, 0.86, 0.72], [0.2, 0.86, 0.72], [0.17, 1.07, 0.5], [-0.17, 1.07, 0.5])
  b.paint("#c9ced2", { rough: 0.2, metal: 1 })
  b.add(mesh((x, y, z) => ball(x, y - 0.06, z + 1.45, 0.13, 0.12, 0.12), [-0.2, -0.12, -1.65, 0.2, 0.24, -1.25], 0.04))
  return b.geometry()
}

/** Where each boat waits, tied to the first dock, and where the person driving it sits. */
export const BERTH = { boat: { x: MARINA.x - 12.4, z: MARINA.z + 33, angle: Math.PI, seat: [-0.42, 0.4, -0.52] }, "jet ski": { x: MARINA.x - 13.4, z: MARINA.z + 45, angle: Math.PI, seat: [0, 0.62, -0.28] } }
const most = 70, m = new Matrix4(), e = new Euler(0, 0, 0, "YXZ")

export default class Boats {
  constructor(engine) {
    this.craft = Object.fromEntries(["boat", "jet ski"].map((kind) => {
      const mesh = new Mesh(kind === "boat" ? runabout("#1d4f78") : jetski("#e0541b"), built({ side: 2 }))
      mesh.matrixAutoUpdate = false
      mesh.layers.enable(1)
      engine.scene.add(mesh)
      mesh.userData.twin = engine.shadows.cast(mesh, { rings: 2 })
      return [kind, mesh]
    }))
    // Foam left behind: a strip that widens and fades as it ages.
    const g = new BufferGeometry()
    this.at = new BufferAttribute(new Float32Array(most * 6), 3).setUsage(DynamicDrawUsage)
    this.old = new BufferAttribute(new Float32Array(most * 6), 3).setUsage(DynamicDrawUsage)
    g.setAttribute("position", this.at)
    g.setAttribute("aOld", this.old)
    g.setIndex(Array.from({ length: most - 1 }, (_, i) => [0, 2, 1, 1, 2, 3].map((k) => k + i * 2)).flat())
    this.foam = new Mesh(g, unlit({
      name: "wake", transparent: true, forceSinglePass: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      vary: "varying vec3 vO;", vertHead: "attribute vec3 aOld;", vertex: "vO=aOld; wp=vec4(p,1.);",
      fragment: "float a=vO.y,x=abs(vO.x),young=(1.-a)*(1.-a); vec2 w=P.xz+vec2(vnoise(P.xz*.8+uTime*.3),vnoise(P.zx*.8-uTime*.3))*1.3; float n=fbm(w*1.5)*.62+vnoise(w*5.3)*.38; float churn=smoothstep(.62,.0,x+(n-.5)*.5)*young,edge=smoothstep(.2,.0,abs(x-.82+(n-.5)*.22))*(1.-a)*.55; alpha=clamp((churn*1.25+edge)*smoothstep(.36-.2*young,.74,n),0.,.92)*vO.z*smoothstep(0.,.05,a)*smoothstep(1.,.8,x); vec3 light=textureLod(uIrr,vec2(.5,.95),0.).rgb*.3+uSunCol*max(uSun.y,0.)*.24; c=vec3(.85,.93,.95)*light;",
    }))
    this.foam.frustumCulled = this.foam.matrixAutoUpdate = this.foam.visible = false
    this.foam.renderOrder = 22
    engine.scene.add(this.foam)
    this.trail = []
  }

  /** Draws both boats when they are in sight of `eye`: `mine` is the one being driven (its state and kind), if any. */
  update(dt, time, eye, mine, kind) {
    for (const name in this.craft) {
      const at = name === kind ? mine : BERTH[name], t = time * 0.9 + at.x * 0.3, pace = name === kind ? Math.min(1, Math.abs(mine.speed) / 18) : 0
      const nose = 0.015 * Math.sin(t * 1.3) - pace * 0.075 - pace * 0.02 * Math.sin(t * 9), lean = 0.025 * Math.sin(t) + (name === kind ? -mine.spin * 0.22 * pace : 0)
      const y = SEA + 0.06 + 0.04 * Math.sin(t * 1.1) + pace * (0.12 + 0.04 * Math.sin(t * 7.3)), mesh = this.craft[name]
      mesh.matrixWorld.makeRotationFromEuler(e.set(nose, at.angle + Math.PI, lean)).setPosition(at.x, y, at.z)
      mesh.visible = mesh.userData.twin.visible = Math.hypot(eye.x - at.x, eye.z - at.z) < 260
      if (name === kind) mine.y = y
    }
    const { trail } = this
    for (const p of trail) p.age += dt
    while (trail.length && trail.at(-1).age > 5) trail.pop()
    if (kind) {
      const back = kind === "boat" ? 2.9 : 1.3, s = Math.sin(mine.angle), c = Math.cos(mine.angle), x = mine.x + s * back, z = mine.z + c * back, power = Math.min(1, Math.abs(mine.speed) / 9)
      const last = trail[1]
      if (!last || Math.hypot(last.x - x, last.z - z) > 1.5) trail.unshift({}), trail.length > most && trail.pop()
      Object.assign(trail[0], { x, z, nx: c, nz: -s, age: 0, power, half: kind === "boat" ? 0.9 : 0.45 })
    }
    this.foam.visible = trail.length > 1
    if (!this.foam.visible) return
    trail.forEach((p, i) => {
      const half = p.half + p.age * 1.15
      this.at.array.set([p.x - p.nx * half, SEA + 0.03, p.z - p.nz * half, p.x + p.nx * half, SEA + 0.03, p.z + p.nz * half], i * 6)
      this.old.array.set([-1, p.age / 5, p.power, 1, p.age / 5, p.power], i * 6)
    })
    this.foam.geometry.setDrawRange(0, (trail.length - 1) * 6)
    this.at.needsUpdate = this.old.needsUpdate = true
  }

  /** The seat of a boat as a matrix, for the figure that drives it. */
  seat(kind) {
    return m.copy(this.craft[kind].matrixWorld).multiply(new Matrix4().makeTranslation(...BERTH[kind].seat))
  }
}
