import { WALK, blocks, dice } from "../city/plan"
import { solids } from "./solids"

// People on the pavements. They stroll round their block, stop to look at things, and jump clear of cars.

const LOOK = 5
/** Where someone `s` metres along the pavement of a block is, keeping `lane` metres from the kerb. */
function onWalk(b, s, lane, out) {
  const x0 = b.x0 - WALK + lane, x1 = b.x1 + WALK - lane, z0 = b.z0 - WALK + lane, z1 = b.z1 + WALK - lane, w = x1 - x0, d = z1 - z0, all = 2 * (w + d)
  s = ((s % all) + all) % all
  if (s < w) (out.x = x0 + s), (out.z = z0), (out.angle = -Math.PI / 2)
  else if ((s -= w) < d) (out.x = x1), (out.z = z0 + s), (out.angle = Math.PI)
  else if ((s -= d) < w) (out.x = x1 - s), (out.z = z1), (out.angle = Math.PI / 2)
  else (out.x = x0), (out.z = z1 - (s - w)), (out.angle = 0)
  return out
}

export default class People {
  constructor(count = 60, seed = 5) {
    this.r = dice(seed)
    this.list = Array.from({ length: count }, (_, id) => ({ id, x: 1e5, y: 0.16, z: 1e5, angle: 0, stride: 0, speed: 0, dodge: 0, fear: 0, size: [0.3, 0.3], mass: 75, look: Array.from({ length: LOOK }, () => this.r()), vx: 0, vz: 0, width: -0.9 }))
    this.near = []
  }

  place(p, eye, close) {
    const { r } = this, at = {}
    for (let k = 0; k < 24; k++) {
      const b = r.pick(blocks)
      if (b.code === "w" && r.chance(0.7)) continue
      const s = r() * 400, lane = r.range(1.5, 3.7)
      onWalk(b, s, lane, at)
      const d = Math.hypot(at.x - eye.x, at.z - eye.z)
      if (d > 155 || d < (close ? 12 : 75)) continue
      Object.assign(p, { block: b, s, lane, way: r.chance(0.5) ? 1 : -1, pace: r.range(1.05, 1.75), pause: 0, wave: 0, x: at.x, z: at.z, dodge: 0, fear: 0, ox: 0, oz: 0 })
      return
    }
    p.x = p.z = 1e5
  }

  // Only the closest pedestrian answers a slow, friendly honk.
  greet(car) {
    if (!car || Math.abs(car.speed) > 5 || car.y > 3) return
    let closest, range = 16
    for (const p of this.near) {
      const distance = Math.hypot(p.x - car.x, p.z - car.z)
      if (p.fear > 0 || distance >= range) continue
      closest = p
      range = distance
    }
    if (!closest || closest.wave > 0) return
    closest.wave = 2
    closest.pause = Math.max(closest.pause, 2)
    closest.face = Math.atan2(closest.x - car.x, closest.z - car.z)
  }

  /** `eye` is where the player is; `cars` are bodies worth running from. */
  step(dt, eye, cars) {
    const { r } = this, at = probe
    this.near.length = 0
    for (const p of this.list) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z)
      if (!p.block || d > 175) { this.place(p, eye, !this.ready); if (p.x > 9e4) continue }
      // A fast car heading this way: run sideways, out of its line.
      for (const c of cars) {
        const dx = p.x - c.x, dz = p.z - c.z, v = Math.hypot(c.vx, c.vz)
        if (v < 4 || Math.abs(dx) > 26 || Math.abs(dz) > 26) continue
        const along = (dx * c.vx + dz * c.vz) / v, off = (dx * -c.vz + dz * c.vx) / v
        if (along < -1 || along > v * 0.95 + 2 || Math.abs(off) > 2.6) continue
        const side = off >= 0 ? 1 : -1, rush = 6.8
        p.wave = 0
        p.fear = 1.4
        p.fx = (-c.vz / v) * side * rush
        p.fz = (c.vx / v) * side * rush
      }
      if (p.fear > 0) {
        p.fear -= dt
        const go = Math.min(1, p.fear * 2)
        p.ox += p.fx * go * dt
        p.oz += p.fz * go * dt
        p.angle += turn(Math.atan2(-p.fx, -p.fz) - p.angle) * Math.min(1, dt * 12)
        p.speed = Math.hypot(p.fx, p.fz) * go
      } else {
        // Drift back to the pavement, then carry on.
        const back = Math.hypot(p.ox, p.oz)
        if (back > 0.05) { const k = Math.min(1, (1.6 * dt) / back); p.ox -= p.ox * k; p.oz -= p.oz * k }
        if (p.pause > 0) (p.pause -= dt), (p.speed = 0)
        else {
          p.speed = p.pace
          p.s += p.pace * p.way * dt
          if (r.chance(dt * 0.02)) p.pause = r.range(1.5, 6)
        }
      }
      onWalk(p.block, p.s, p.lane, at)
      const x = at.x + p.ox, z = at.z + p.oz
      p.vx = (x - p.x) / Math.max(dt, 1e-3)
      p.vz = (z - p.z) / Math.max(dt, 1e-3)
      p.x = x
      p.z = z
      // Step round lamp posts and benches.
      if (d < 60) solids.touch(p.x, p.z, 0.32, 0.2, (_s, nx, nz, depth) => { if (depth < 1) (p.x += nx * depth), (p.z += nz * depth) })
      if (p.wave > 0) {
        p.wave -= dt
        p.angle += turn(p.face - p.angle) * Math.min(1, dt * 8)
      } else if (p.fear <= 0) { const face = back_(p) ? Math.atan2(p.ox, p.oz) : at.angle + (p.way > 0 ? 0 : Math.PI); p.angle += turn(face - p.angle) * Math.min(1, dt * 5) }
      p.stride += p.speed * dt
      if (d < 30) this.near.push(p)
    }
    this.ready = true
    return this.near
  }
}
const back_ = (p) => p.pause <= 0 && Math.hypot(p.ox, p.oz) > 1.2
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const probe = {}
