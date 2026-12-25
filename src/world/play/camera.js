import { MathUtils, Matrix4, Vector3 } from "three"
import { groundAt, solids } from "./solids"

const { lerp, damp, clamp } = MathUtils
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const at = new Vector3(), to = new Vector3(), basis = new Matrix4(), up = new Vector3(0, 1, 0)

/** How each kind of player is followed: distance, height, where it looks, how far over the shoulder, lens in degrees. */
const VIEWS = {
  car: [{ far: 5.1, high: 1.62, aim: 1.02, ahead: 2.6, lens: 52 }, { far: 7.6, high: 2.5, aim: 1.1, ahead: 3.2, lens: 50 }, { hood: true, lens: 62 }],
  walk: [{ far: 3.5, high: 1.8, aim: 1.45, ahead: 1.6, side: 0.62, lens: 50 }, { far: 5.6, high: 2.5, aim: 1.4, ahead: 1, lens: 48 }],
  boat: [{ far: 9, high: 3.1, aim: 1.2, ahead: 4, lens: 54 }, { far: 14, high: 5, aim: 1.4, ahead: 5, lens: 50 }],
}
/** Just above the bonnet of each body: metres ahead of the car's middle, and up. */
const BONNET = { gt: [0.85, 1.2], wedge: [0.9, 1.12], muscle: [0.85, 1.28], rover: [1.05, 1.58] }
/** The film behind the title: from, to, looking from, looking to, seconds. Shots that follow the car measure from it: ahead, left, up. */
const SHOTS = [
  { car: 430, path: [[-5.9, -0.9, 1.25], [-5.4, 0.7, 1.05], [3, 0, 0.95], [4, 0, 0.95]], long: 12 },
  { path: [[-420, 52, 470], [-330, 44, 462], [-90, 30, 360], [0, 36, 300]], long: 12 },
  { car: 300, path: [[6.3, 2.9, 0.78], [4.9, 4.2, 1.06], [0.3, 0, 0.7], [0.1, 0, 0.7]], long: 10 },
  { path: [[250, 118, 120], [196, 128, 40], [30, 40, -170], [0, 44, -190]], long: 12 },
  { path: [[62, 5, 262], [18, 9, 246], [-20, 34, 40], [10, 40, -60]], long: 11 },
  { path: [[-196, 9, 236], [-120, 12, 262], [-146, 15, 320], [-150, 13, 322]], long: 11 },
  { path: [[44, 104, -872], [-34, 98, -868], [0, 104, -936], [0, 60, -600]], long: 11 },
]

export default class Chase {
  constructor(camera) {
    this.camera = camera
    this.mode = 0
    this.yaw = 0
    this.lift = 0
    this.far = 6
    this.lens = 52
    this.look = { x: 0, y: 0, idle: 9 } // the visitor's own glance round
    this.shake = 0
    this.calm = false // for visitors who asked their device for less motion: no shaking and a lens that stays put
    this.time = 0
    this.pos = new Vector3()
    this.vel = new Vector3()
    this.shot = -1
  }

  next() {
    this.mode = (this.mode + 1) % 3
  }

  glance(dx, dy) {
    this.look.x = clamp(this.look.x - dx, -Math.PI, Math.PI)
    this.look.y = clamp(this.look.y + dy, -0.35, 0.85)
    this.look.idle = 0
  }

  /** Jumps straight behind the player, for a new place. */
  snap(you) {
    this.yaw = you.angle
    this.lift = you.y
    this.fresh = true
  }

  lensTo(fov) {
    // Tall phone screens need a wider lens to see the same street.
    const { camera } = this, tall = camera.aspect < 1 ? Math.min(1.45, 1 / Math.pow(camera.aspect, 0.55)) : 1, f = Math.min(92, fov * tall)
    if (Math.abs(camera.fov - f) < 0.01) return
    camera.fov = f
    camera.updateProjectionMatrix()
  }

  /** Follows a car, a walker or a boat. `you` has x, y, z, angle, speed and, for cars, side, boost and hits. */
  follow(dt, kind, you) {
    const { camera, look } = this, views = VIEWS[kind], view = views[this.mode % views.length], pace = Math.hypot(you.vx || 0, you.vz || 0) || Math.abs(you.speed)
    this.time += dt
    look.idle += dt
    if (look.idle > (pace > 2 ? 1.1 : 6)) { look.x = damp(look.x, 0, 3, dt); look.y = damp(look.y, 0, 3, dt) }
    // Between where the nose points and where the car is really going, so a drift shows the car's side. It lags a little
    // behind the steering: that way the car is seen to turn, not the whole town round it.
    const slide = kind === "car" && pace > 5 && you.speed > 0 ? clamp(Math.atan2(you.side, you.speed), -0.9, 0.9) * 0.62 : 0
    const swing = wrap(you.angle - slide - this.yaw)
    this.yaw += swing * (this.fresh ? 1 : 1 - Math.exp(-dt * (kind === "walk" ? 6 : 3 + Math.min(pace, 30) * 0.08)))
    this.lift = this.fresh ? you.y : damp(this.lift, you.y, 9, dt)
    for (const h of you.hits || []) this.shake = Math.max(this.shake, Math.min(1, h.force * 0.06))
    this.shake = damp(this.shake, 0, 5, dt)
    const fast = kind === "car" && !this.calm ? clamp(pace / 75, 0, 1) : 0, boost = this.calm ? 0 : you.boost || 0
    if (this.calm) this.shake = 0
    const rumble = this.shake * 0.12 + fast * fast * 0.012 + boost * 0.008, t = this.time * 31
    const jx = Math.sin(t) * rumble + Math.sin(t * 1.73) * rumble * 0.5, jy = Math.sin(t * 1.31 + 2) * rumble

    if (view.hood) {
      const s = Math.sin(you.angle), c = Math.cos(you.angle), [front, high] = BONNET[you.spec.body], y = this.lift + high + Math.sin(you.pitch || 0) * front
      camera.position.set(you.x - s * front + c * jx * 0.4, y + jy * 0.4, you.z - c * front)
      const a = you.angle + look.x, pitch = (you.pitch || 0) - look.y * 0.6 - 0.035
      to.set(camera.position.x - Math.sin(a) * 10, y + Math.tan(pitch) * 10, camera.position.z - Math.cos(a) * 10)
      camera.lookAt(to)
      camera.rotateZ((you.roll || 0) * 0.6)
      this.lens = damp(this.lens, view.lens + fast * 16 + boost * 8, 4, dt)
      return this.finish(dt)
    }

    const a = this.yaw + look.x, s = Math.sin(a), c = Math.cos(a), k = view.far * (1 + fast * 0.1 - boost * 0.06), high = view.high + look.y * view.far * 0.9
    at.set(you.x, this.lift + view.aim, you.z)
    // Pull the camera in front of whatever would block the view. Posts and signs are too thin to matter.
    let free = k
    for (let d = 1.2; d <= k + 0.3; d += 0.45) {
      let hit = false
      solids.touch(you.x + s * d, you.z + c * d, 0.32, this.lift + (high * d) / k - 0.4, (o) => { if (o.poly ? !o.snap : o.r > 0.6) hit = true })
      if (hit) { free = Math.max(0.9, d - 0.6); break }
    }
    this.far = free < this.far ? damp(this.far, free, 18, dt) : damp(this.far, free, 3, dt)
    if (this.fresh) this.far = free
    const share = this.far / k, x = you.x + s * this.far, z = you.z + c * this.far
    const floor = groundAt(x, z, this.lift + 1.5), y = Math.max(this.lift + lerp(view.aim + 0.25, high, share), (floor.kind === "water" ? -0.9 : floor.y) + 0.45)
    // Over the shoulder on foot, unless something is close behind.
    const over = (view.side || 0) * Math.min(1, share)
    camera.position.set(x + c * (jx + over), y + jy, z - s * (jx + over))
    to.set(you.x - s * view.ahead + c * over, at.y + (kind === "car" ? Math.sin(you.pitch || 0) * 2 : 0) - look.y * 0.6, you.z - c * view.ahead - s * over)
    camera.lookAt(to)
    this.lens = damp(this.lens, view.lens + fast * 20 + boost * 11, 3.5, dt)
    this.finish(dt)
  }

  /** Walks round something on show. `side` shifts it away from the panel that covers part of the screen. */
  show(dt, { x, y, z }, turn, { far = 6.4, high = 1.25, side = 0, lens = 34 } = {}) {
    const { camera } = this
    this.yaw = turn
    camera.position.set(x + Math.sin(turn) * far, y + high, z + Math.cos(turn) * far)
    camera.lookAt(x, y + 0.62, z)
    this.lens = camera.fov = camera.aspect < 1 ? lens * 1.25 : lens
    camera.updateProjectionMatrix()
    this.shift(side, 0.34)
    this.finish(dt, true)
  }

  /** Moves the lens itself, so a car keeps its proportions beside the words: sideways on wide screens, up on tall ones. */
  shift(side, up_) {
    const { camera } = this
    if (camera.aspect > 1) basis.makeTranslation(side, 0, 0)
    else basis.makeTranslation(0, up_, 0)
    camera.projectionMatrix.premultiply(basis)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.skewed = true
  }

  /**
   * The film behind the title. `drive(from, t)` puts the car on the bridge and returns it. The answer is how dark
   * the picture should be while one shot follows another.
   */
  film(dt, still, drive) {
    const { camera } = this
    this.time += still ? 0 : dt
    let t = this.time, i = 0
    while (t > SHOTS[i % SHOTS.length].long) t -= SHOTS[i++ % SHOTS.length].long
    const { car, path: [a, b, c, d], long } = SHOTS[i % SHOTS.length], k = still ? 0.4 : t / long, eye = a.map((v, q) => lerp(v, b[q], k)), aim = c.map((v, q) => lerp(v, d[q], k))
    this.lens = car ? 40 : 46
    if (this.shot !== i) (this.shot = i), (this.cut = true)
    if (car) {
      if (camera.aspect < 1) (eye[0] *= 1.4), (eye[1] *= eye[0] < 0 ? 0.5 : 1.3), (eye[2] *= 1.2) // room for the whole car on a phone
      const { x, y, z, angle } = drive(car, still ? 4 : t), s = Math.sin(angle), n = Math.cos(angle), put = (v, [ahead, left, high]) => v.set(x - s * ahead - n * left, y + high, z - n * ahead + s * left)
      put(camera.position, eye)
      camera.lookAt(put(to, aim))
      camera.fov = 0
      this.lensTo(this.lens)
      this.shift(0.44, 0.42)
    } else {
      camera.position.set(...eye)
      camera.lookAt(to.set(...aim))
    }
    this.finish(dt, Boolean(car))
    // The first shot starts from the loading picture, which is the same view, so it needs no fade.
    return still || this.time < 1 ? 0 : Math.max(1 - t / 0.9, 1 - (long - t) / 0.7, 0)
  }

  finish(dt, set) {
    const { camera, pos, vel } = this
    if (!set) {
      if (this.skewed) camera.fov = 0
      this.skewed = false
      this.lensTo(this.lens)
    }
    vel.copy(camera.position).sub(pos).divideScalar(Math.max(dt, 1e-3))
    if (vel.length() > 200) vel.set(0, 0, 0)
    pos.copy(camera.position)
    camera.up.copy(up)
    this.fresh = false
  }
}
