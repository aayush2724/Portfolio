import { Color, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three"
import { built } from "../gfx/build"
import { G } from "../gfx/shared"
import { MODELS } from "./models"
import { bodyOf, coat } from "./coat"
import { worn } from "./wear"
import { wheel } from "./wheel"

/** How coarse a body is, in metres, and how far away it is used. */
const LEVELS = [[0.075, 46], [0.15, 130], [0.3, 200], [0.5, 400]], MOST = 90
const m = new Matrix4(), w = new Matrix4(), at = new Vector3(), q = new Quaternion(), e = new Euler(0, 0, 0, "YXZ"), one = new Vector3(1, 1, 1), colour = new Color()

/** The cosine of the angle from the middle of the picture to a little past its edge. */
export const sight = (camera) => Math.cos(Math.min(1.45, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) + 0.16))

/** Headlights or tail lamps, whichever end of a car faces the camera. */
export function halo(car, [wide, long], eye, glow) {
  const night = G.uNight.value, dx = car.x - eye.x, dz = car.z - eye.z, d = Math.hypot(dx, dz) || 1
  if ((night < 0.15 && !car.brake) || d > 330) return
  const s = Math.sin(car.angle), c = Math.cos(car.angle), half = wide * 0.72, facing = (dx * s + dz * c) / d // 1 when it drives towards us
  const front = facing > 0, power = Math.pow(Math.abs(facing), front ? 3 : 1.4), side = front ? -1 : 1, h = car.kind === "bus" ? 0.75 : front ? 0.68 : 0.86
  if (front && night < 0.15) return
  for (const k of [half, -half]) {
    const x = car.x + c * k + s * long * side, z = car.z - s * k + c * long * side
    if (front) glow(x, car.y + h, z, 5.5 * power * night, 5.2 * power * night, 4.6 * power * night, 1.5)
    else glow(x, car.y + h, z, (1.1 * night + 2.6 * car.brake) * power, 0.03, 0.02, 0.9)
  }
}

/** Draws every other car on the road: one mesh per model and distance, however many cars there are. */
export default class Fleet {
  constructor(engine, kinds = ["sedan", "hatch", "suv", "van", "taxi", "bus"]) {
    this.engine = engine
    this.kinds = {}
    for (const kind of kinds) {
      const material = worn(coat(kind, { fleet: true }))
      this.kinds[kind] = { spec: MODELS[kind], levels: LEVELS.map(([cell], i) => this.instances(bodyOf(kind, cell).clone(), material, MOST, i === 0)) }
    }
    this.wheels = this.instances(wheel({ design: "split", detail: 0, tint: "#8d9196" }), built(), MOST * 4, true, false)
  }

  instances(geometry, material, count, cast, paint = true) {
    const mesh = new InstancedMesh(geometry, material, count)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    if (paint) for (const name of ["aPaint", "aLamps"]) geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage))
    mesh.frustumCulled = mesh.matrixAutoUpdate = false
    mesh.layers.enable(1)
    mesh.count = 0
    this.engine.scene.add(mesh)
    if (cast) this.engine.shadows.cast(mesh, { rings: 2 })
    return mesh
  }

  /** `lists` are arrays of cars from traffic.js. `glow(x, y, z, r, g, b, size)` is called for each lamp worth a halo. */
  update(lists, glow) {
    const { camera } = this.engine, { x: cx, z: cz } = camera.position, look = camera.matrixWorld.elements, night = G.uNight.value, seen = sight(camera)
    const all = [this.wheels, ...Object.values(this.kinds).flatMap((k) => k.levels)]
    all.forEach((mesh) => (mesh.count = 0))
    this.frame = (this.frame || 0) + 1
    this.close = []
    for (const list of lists)
      for (const car of list) {
        const dx = car.x - cx, dz = car.z - cz, d = Math.hypot(dx, dz)
        // Cars outside the picture may still throw a shadow or show in a mirror when they are close.
        if (d > LEVELS.at(-1)[1] || (d > 34 && dx * look[8] + dz * look[10] > -d * seen)) continue
        const kind = this.kinds[car.kind], mesh = kind.levels[LEVELS.findIndex(([, to]) => d <= to)], i = mesh.count
        if (i >= MOST) continue
        mesh.count++
        const pitch = -(car.rise || 0) + (car.dip || 0)
        m.compose(at.set(car.x, car.y, car.z), q.setFromEuler(e.set(pitch, car.angle + Math.PI, car.lean || 0)), one)
        m.toArray(mesh.instanceMatrix.array, i * 16)
        const { aPaint, aLamps } = mesh.geometry.attributes, on = car.parked ? 0 : 0.12 + 0.88 * night
        car.tone ??= colour.set(car.paint).toArray()
        aPaint.array.set(car.tone, i * 4)
        aPaint.array[i * 4 + 3] = car.kind === "taxi" || car.kind === "bus" ? 0 : 0.35
        aLamps.array.set([on, on * 0.8, car.parked ? 0 : car.brake, 0], i * 4)
        const { axle: [zf, zr], track: [tf, tr], radius } = kind.spec
        if (d < LEVELS[1][1] && this.wheels.count + 4 <= MOST * 4)
          for (let k = 0; k < 4; k++) {
            const right = k % 2 ? 1 : -1, front = k < 2
            // The wheel is modelled facing +x; the ones on the other side are turned round.
            w.makeRotationFromEuler(e.set(right > 0 ? car.turned % 6.2832 : -(car.turned % 6.2832), right > 0 ? 0 : Math.PI, 0, "YXZ")).scale(at.setScalar(radius / 0.345)).setPosition(right * (front ? tf : tr), radius, front ? zf : zr)
            w.premultiply(m).toArray(this.wheels.instanceMatrix.array, this.wheels.count++ * 16)
          }
        if (glow && !car.parked) halo(car, car.size, camera.position, glow)
        // The nearest moving cars stay sharp under the motion blur, each measured against its own speed.
        if (d < 46 && !car.parked && car.speed > 3) {
          if (!car.now) (car.now = new Matrix4()), (car.last = new Matrix4()), (car.box = new Vector3())
          car.last.copy(car.seen === this.frame - 1 ? car.now : m)
          car.now.copy(m)
          car.box.set(car.size[0] + 0.25, kind.spec.bounds[1] + 0.2, car.size[1] + 0.2)
          car.seen = this.frame
          car.far = d
          this.close.push(car)
        }
      }
    this.close.sort((a, b) => a.far - b.far)
    for (const mesh of all) {
      mesh.visible = mesh.count > 0
      if (!mesh.count) continue
      const { aPaint, aLamps } = mesh.geometry.attributes
      for (const a of [mesh.instanceMatrix, aPaint, aLamps]) {
        if (!a) continue
        a.clearUpdateRanges()
        a.addUpdateRange(0, mesh.count * a.itemSize)
        a.needsUpdate = true
      }
    }
  }
}
