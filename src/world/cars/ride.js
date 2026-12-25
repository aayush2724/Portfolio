import { Euler, Group, Matrix4, Mesh, Vector3 } from "three"
import { G } from "../gfx/shared"
import { geometry } from "../gfx/solid"
import { built } from "../gfx/build"
import { GT, buildBody } from "./body"
import { carPaint, skin } from "./paint"
import { MODELS } from "./models"
import { bodyOf, coat } from "./coat"
import { frames, signLook, signs, tail } from "./trim"
import { Marks, dented, worn } from "./wear"
import { caliper, wheel } from "./wheel"

/** The eight cars in the garage: body, paint, rim and the small details that tell twins apart. */
export const GARAGE = {
  "Sunset GT": { model: "gt", badge: "SUNSET", paint: "#9c1d0a", rim: "split", tint: "#3a3c40", brake: "#e8b10c" },
  "Mint Rover": { model: "rover", badge: "ROVER", paint: "#2d6f60", flake: 0.15, rim: "rugged", tint: "#26282b", brake: "#2b2d31" },
  "Violet Comet": { model: "wedge", badge: "COMET", paint: "#2d0f74", rim: "blade", tint: "#a48434", brake: "#e8b10c" },
  "Coast Patrol": { model: "rover", badge: "PATROL", paint: "#bd7408", flake: 0.1, rim: "rugged", tint: "#8d9196", brake: "#2b2d31" },
  "Midnight RS": { model: "muscle", badge: "MIDNIGHT", paint: "#0c2450", rim: "star", tint: "#9ea3a9", brake: "#b01c12" },
  "Coral Cruiser": { model: "muscle", badge: "CORAL", paint: "#92242a", rim: "mesh", tint: "#26282b", brake: "#2b2d31" },
  "Ocean Sprint": { model: "gt", badge: "OCEAN", paint: "#034c66", rim: "mesh", tint: "#b9bcc0", brake: "#b01c12" },
  "Lilac Wave": { model: "wedge", badge: "LILAC", paint: "#6a549e", rim: "star", tint: "#2b2d31", brake: "#7b62b4" },
}

const m = new Matrix4(), e = new Euler(0, 0, 0, "YXZ"), v = new Vector3(), flip = new Vector3(1, 1, -1)
let shared
const gt = {}, fittings = {}

/** The car you drive: a finely made body, four wheels that steer and turn, and lamps that light the road. */
export default class Ride {
  constructor(engine, name, { cell = engine.tier.cell, owner = "AAYUSH" } = {}) {
    this.engine = engine
    this.name = name
    const look = GARAGE[name] || GARAGE["Sunset GT"], { model, flake = 0.5 } = look
    this.spec = model === "gt" ? GT : MODELS[model]
    this.group = new Group()
    this.group.matrixWorldAutoUpdate = false
    this.twins = []
    const { spec } = this, light = cell > 0.05
    if (model === "gt") {
      gt[cell] ??= geometry(buildBody(GT, cell))
      gt.skin ??= skin(GT, { small: light })
      gt.frames ??= frames(GT)
    }
    this.marks = new Marks()
    this.paint = worn(model === "gt" ? carPaint(gt.skin, { color: look.paint, flake }) : coat(model, { color: look.paint, flake }), this.marks)
    this.body = this.add(model === "gt" ? gt[cell] : bodyOf(model, cell), this.paint)
    shared ??= built()
    this.trim = dented(built(), this.marks)
    for (const m of [this.paint, this.trim, shared]) m.uniforms.uCubeAt = G.uCubeAt
    const fit = (fittings[model] ??= { tail: tail(spec), signs: signs(spec) })
    this.fitted = [this.add(fit.signs, (this.letters = dented(signLook(owner, look.badge), this.marks)), false), this.add(fit.tail, this.trim, false), ...(model === "gt" ? [this.add(gt.frames, this.trim, false)] : [])]
    const rim = spec.radius - (model === "rover" ? 0.13 : 0.09)
    this.wheels = spec.axle.flatMap((z, i) => {
      const w = wheel({ design: look.rim, radius: spec.radius, width: spec.tyre[i], rim, tint: look.tint, detail: light ? 0 : 1 }), c = caliper(look.brake, rim, spec.tyre[i] / 2)
      return [1, -1].map((side) => ({ side, front: !i, x: side * spec.track[i], z, tyre: this.add(w, shared), caliper: this.add(c, shared, false) }))
    })
    this.box = new Vector3(1.3, spec.bounds[1] + 0.2, spec.bounds[0] + 0.25)
    this.last = new Matrix4()
    this.now = new Matrix4()
    engine.scene.add(this.group)
  }

  add(shape, material, cast = true) {
    const mesh = new Mesh(shape, material)
    mesh.matrixAutoUpdate = mesh.frustumCulled = false
    mesh.layers.enable(1)
    this.group.add(mesh)
    if (cast) this.twins.push(this.engine.shadows.cast(mesh, { rings: 2 }))
    return mesh
  }

  show(on) {
    this.group.visible = on
    this.twins.forEach((t) => (t.visible = on))
  }

  /** Puts every part where the physics says it is. `lamps` is 0 to 1, `beam` whether this car lights the road. */
  update(car, { beam = true } = {}) {
    const { now, last, spec } = this, { sway } = car, night = G.uNight.value
    last.copy(this.body.matrixWorld)
    now.makeRotationFromEuler(e.set(-car.pitch, car.angle + Math.PI, car.roll)).setPosition(car.x, car.y, car.z)
    this.body.matrixWorld.copy(now).multiply(m.makeRotationFromEuler(e.set(sway.pitch, 0, -sway.roll)).setPosition(0, sway.heave, 0))
    // Where the body was, rocking on its springs included, or its letters and edges smear.
    last.multiply(m.copy(this.body.matrixWorld).invert()).multiply(now)
    for (const part of this.fitted) part.matrixWorld.copy(this.body.matrixWorld)
    const droop = Math.min(car.air * 0.3, 0.06), turn = car.turned % (Math.PI * 2)
    for (const w of this.wheels) {
      const yaw = (w.front ? car.steer : 0) + (w.side > 0 ? 0 : Math.PI)
      w.tyre.matrixWorld.copy(now).multiply(m.makeRotationFromEuler(e.set(w.side > 0 ? turn : -turn, yaw, 0)).setPosition(w.x, spec.radius - droop, w.z))
      w.caliper.matrixWorld.copy(now).multiply(m.makeRotationFromEuler(e.set(0, yaw, 0)).setPosition(w.x, spec.radius - droop, w.z))
      if (w.side < 0) w.caliper.matrixWorld.scale(flip)
    }
    this.paint.uniforms.uLamps.value.set(0.3 + 0.9 * night, 0.25 + 0.75 * night, car.brake, car.gear < 0 ? 0.35 : 0)
    if (!beam) return
    G.uHeadPos.value.copy(v.set(0, 0.72, spec.bounds[0] - 0.1).applyMatrix4(now))
    G.uHeadDir.value.set(0, -0.05, 1).transformDirection(now)
    G.uHead.value = 34 * night
    G.uTail.value = night
  }

  /** Where the exhausts end, in the world. */
  *pipes() {
    const [x, y] = { gt: [0.56, 0.262], wedge: [0.12, 0.52], muscle: [0.5, 0.3] }[this.spec.name] ?? [0.36, 0.3]
    for (const side of [1, -1]) yield v.set(side * x, y, -this.spec.bounds[0] + 0.12).applyMatrix4(this.now)
  }

  dispose() {
    this.group.removeFromParent()
    this.twins.forEach((t) => t.removeFromParent())
    for (const m of [this.paint, this.trim, this.letters]) m.dispose()
    this.wheels.filter((_, i) => i % 2 === 0).forEach((w) => (w.tyre.geometry.dispose(), w.caliper.geometry.dispose()))
  }
}
