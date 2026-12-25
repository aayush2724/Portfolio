import { AVENUES, BEACH, MAIN, STREETS, WALK, aveHalf, blocks, dice, strHalf } from "../city/plan"
import { light } from "../city/furnish"
import { ribbons } from "../city/land"
import { CAFE_SPOT, MARINA_SPOT, SITES, addresses, stopSpot } from "../city/places"
import { solids } from "./solids"

// Everyone else on the road. Cars follow closed loops that only ever turn right, so nobody has to cross
// oncoming traffic; lights, the car in front and the player decide how fast they go.

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
/** Middle of lane `k` (0 is nearest the centre line) on a road `half` wide, in metres from its centre. */
export const laneAt = (half, k) => (half > 12 ? 4.15 + 3.5 * Math.min(k, 2) : half > 7.5 ? 1.95 + 3.7 * Math.min(k, 1) : 2.15)

/** Turns corner points into an evenly sampled closed path with rounded corners: [x, z, heading] every `STEP` metres. */
const STEP = 1.5
export function smooth(corners, r = 6) {
  const line = [], n = corners.length
  corners.forEach((b, i) => {
    const a = corners[(i + n - 1) % n], c = corners[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1])
    const p = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r], q = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r]
    for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; line.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]) }
  })
  return sample(line.map(([x, z]) => [x, 0, z]))
}
export function sample(line) {
  const far = [0], n = line.length
  for (let i = 1; i <= n; i++) { const a = line[i - 1], b = line[i % n]; far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2])) }
  const length = far[n], count = Math.floor(length / STEP), pts = new Float32Array(count * 4)
  for (let k = 0, i = 0; k < count; k++) {
    const s = (k / count) * length
    while (far[i + 1] < s) i++
    const a = line[i], b = line[(i + 1) % n], t = (s - far[i]) / (far[i + 1] - far[i] || 1)
    pts.set([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0], k * 4)
  }
  for (let k = 0; k < count; k++) { const q = ((k + 1) % count) * 4, p = ((k + count - 1) % count) * 4; pts[k * 4 + 3] = Math.atan2(-(pts[q] - pts[p]), -(pts[q + 2] - pts[p + 2])) }
  return { pts, count, length: count * (length / count), step: length / count }
}
export function pointOn(path, s, out) {
  const k = (((s / path.step) % path.count) + path.count) % path.count, i = Math.floor(k), t = k - i, a = i * 4, b = ((i + 1) % path.count) * 4, p = path.pts
  out.x = p[a] + (p[b] - p[a]) * t
  out.y = p[a + 1] + (p[b + 1] - p[a + 1]) * t
  out.z = p[a + 2] + (p[b + 2] - p[a + 2]) * t
  out.angle = p[a + 3] + wrap(p[b + 3] - p[a + 3]) * t
  out.rise = Math.atan2(p[b + 1] - p[a + 1], path.step)
  return out
}

/** A clockwise loop round the blocks between avenues i0..i1 and streets j0..j1. */
function loop(i0, i1, j0, j1, k) {
  const north = STREETS[j0] + laneAt(strHalf(j0), k), south = STREETS[j1] - laneAt(strHalf(j1), k), west = AVENUES[i0] + laneAt(aveHalf(i0), k), east = AVENUES[i1] - laneAt(aveHalf(i1), k)
  const path = smooth([[east, north], [east, south], [west, south], [west, north]])
  const stops = [], find = (x, z) => { let best = 0, d = 1e9; for (let q = 0; q < path.count; q++) { const e = Math.hypot(path.pts[q * 4] - x, path.pts[q * 4 + 2] - z); if (e < d) (d = e), (best = q) } return best * path.step }
  const add = (x, z, i, j, ns) => stops.push({ s: find(x, z), i, j, ns })
  for (let i = i0 + 1; i <= i1; i++) add(AVENUES[i] - aveHalf(i) - 6.4, north, i, j0, false)
  for (let j = j0 + 1; j <= j1; j++) add(east, STREETS[j] - strHalf(j) - 6.4, i1, j, true)
  for (let i = i1 - 1; i >= i0; i--) add(AVENUES[i] + aveHalf(i) + 6.4, south, i, j1, false)
  for (let j = j1 - 1; j >= j0; j--) add(west, STREETS[j] + strHalf(j) + 6.4, i0, j, true)
  return { ...path, stops: stops.sort((a, b) => a.s - b.s), pace: 12.5 }
}
export const loops = (() => {
  const r = dice(2024), out = []
  for (let n = 0; n < 46; n++) {
    const w = r.int(1, 4), h = r.int(1, 3), i0 = r.int(0, 8 - w), j0 = r.int(0, 8 - h)
    out.push(loop(i0, i0 + w, j0, j0 + h, r.int(0, 2)))
  }
  // The boulevard and the beach road always have through traffic.
  for (const [a, b, c, d, k] of [[MAIN, 8, 0, 8, 0], [0, MAIN, 0, 8, 0], [MAIN, 6, 2, 8, 1], [2, MAIN, 1, 8, 1], [0, 8, 4, BEACH, 1], [1, 7, 6, BEACH, 0]]) out.push(loop(a, b, c, d, k))
  const ring = ribbons[0].points.slice(0, -1), n = ring.length
  for (const side of [1, -1])
    for (const [k, off] of [2.85, 6.45, 10.05].entries()) {
      const line = ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [p[0] - ((b[2] - a[2]) / l) * off * side, p[1], p[2] + ((b[0] - a[0]) / l) * off * side] })
      out.push({ ...sample(side > 0 ? line : line.reverse()), stops: [], pace: 27 - k * 3, ring: true })
    }
  return out
})()

const RING = loops.filter((l) => l.ring), TOWN = loops.filter((l) => !l.ring)

/** Body types on the road: half width, half length, mass, how common. */
export const KINDS = { sedan: { size: [0.92, 2.3], mass: 1450, share: 9 }, hatch: { size: [0.9, 2], mass: 1200, share: 6 }, suv: { size: [0.98, 2.35], mass: 1900, share: 6 }, van: { size: [1, 2.6], mass: 2100, share: 3 }, taxi: { size: [0.92, 2.3], mass: 1500, share: 4 }, bus: { size: [1.28, 5.4], mass: 9000, share: 1 } }
const LIST = Object.entries(KINDS).flatMap(([kind, { share }]) => Array(share).fill(kind))
export const PAINTS = ["#e8e8e6", "#d2d4d6", "#9ca1a6", "#3a3d41", "#111316", "#111316", "#8b1c1c", "#1d3f6e", "#2a5a4a", "#6b5a45", "#b8a98a", "#274a7d", "#7a2230", "#c9c3b4", "#e8e8e6"]

/** Cars at the kerb: data for the whole town, clear of doors, corners and bus stops. */
export const parked = (() => {
  const r = dice(909), out = [], doors = [...Object.keys(SITES).map(stopSpot), CAFE_SPOT, MARINA_SPOT, ...addresses(39)]
  const put = (x, z, angle) => { if (doors.every((d) => Math.hypot(d.x - x, d.z - z) > 10.5)) out.push(body(r.pick(LIST.filter((k) => k !== "bus" && k !== "taxi")), r.pick(PAINTS), { x, y: 0, z, angle: angle + r.range(-0.03, 0.03), parked: true })) }
  for (const b of blocks) {
    const full = { h: 0.42, w: 0.2 }[b.code] ?? 0.55
    for (const [z, j, angle] of [[STREETS[b.j] + strHalf(b.j) - 1.15, b.j, -Math.PI / 2], [STREETS[b.j + 1] - strHalf(b.j + 1) + 1.15, b.j + 1, Math.PI / 2]]) {
      if (j === BEACH) continue
      // Bays are 6.2 m apart; the marks on the road start from the world's origin.
      for (let k = Math.ceil((b.x0 - WALK + 13) / 6.2); (k + 1) * 6.2 < b.x1 + WALK - 12; k++) if (r.chance(full)) put((k + 1) * 6.2, z, angle)
    }
  }
  return out
})()
function body(kind, paint, at) {
  const car = { kind, paint, ...at, size: KINDS[kind].size, mass: KINDS[kind].mass, vx: 0, vz: 0, spin: 0, speed: 0, rise: 0, tilt: 0, loose: 0, still: 0, brake: 0, turned: 0 }
  car.hit = (jx, jz, ox, oz) => {
    car.vx += jx / car.mass
    car.vz += jz / car.mass
    car.spin += ((oz * jx - ox * jz) * -0.45) / (car.mass * car.size[1] * car.size[1])
    car.loose = 1
    car.still = 0
  }
  return car
}

export default class Traffic {
  constructor(count = 60, seed = 7) {
    this.r = dice(seed)
    this.time = 0
    this.cars = Array.from({ length: count }, () => ({ ...body("sedan", "#fff", { x: 1e5, y: 0, z: 1e5, angle: 0 }), path: null, s: 0, wait: 0 }))
    this.cars.forEach((c) => { const b = body(c.kind, c.paint, c); c.hit = (...a) => { Object.assign(b, { vx: c.vx, vz: c.vz, spin: c.spin, mass: c.mass, size: c.size }); b.hit(...a); Object.assign(c, { vx: b.vx, vz: b.vz, spin: b.spin, loose: 1, still: 0 }) } })
    this.near = []
    this.closed = "" // "town" or "ring" while those roads are kept clear
    this.also = [] // other bodies worth stopping for: { x, y, z, vx, vz, size }
  }

  /** Puts a car somewhere on the road at a distance the player will not notice. */
  place(car, eye, close) {
    const { r } = this, at = {}
    const open = this.closed === "town" ? RING : this.closed === "ring" ? TOWN : loops
    for (let tries = 0; tries < 40; tries++) {
      const path = r.pick(eye.y > 4 && open === loops && r.chance(0.6) ? RING : open), s = r() * path.length
      pointOn(path, s, at)
      const d = Math.hypot(at.x - eye.x, at.z - eye.z), ahead = (at.x - eye.x) * -Math.sin(eye.angle) + (at.z - eye.z) * -Math.cos(eye.angle)
      // Down in the streets the buildings hide whatever is not on your own road.
      const hidden = eye.y < 4 && !path.ring && Math.min(Math.abs(at.x - eye.x), Math.abs(at.z - eye.z)) > 45
      if (d > 340 || d < (close ? 22 : hidden ? 110 : ahead > 0 ? 220 : 90) || path.stops.some((q) => Math.abs(q.s - s) < 4)) continue
      if (this.cars.some((o) => o !== car && Math.abs(o.x - at.x) < 14 && Math.abs(o.z - at.z) < 14)) continue
      const kind = path.ring ? r.pick(LIST.filter((k) => k !== "taxi")) : r.pick(LIST), { size, mass } = KINDS[kind]
      Object.assign(car, at, { path, s, kind, size, mass, paint: kind === "taxi" ? "#e9a81c" : kind === "bus" ? "#e4e6e8" : r.pick(PAINTS), pace: path.pace * r.range(0.82, 1.12), speed: path.pace * 0.7, loose: 0, still: 0, spin: 0, wait: 0, tilt: 0 })
      return
    }
    car.path = null
    car.x = car.z = 1e5
  }

  /** `eye` is the player: { x, y, z, angle, vx, vz, size }. `on` is false while the player has no body on the road. */
  step(dt, eye, time, on = true) {
    this.time = time
    const { cars } = this, first = !this.ready
    this.ready = true
    // With the town closed only the ring road is left, which has room for fewer.
    const most = this.closed === "town" ? Math.min(cars.length, 24) : cars.length
    for (const [i, car] of cars.entries()) {
      if (i >= most) { car.path = null; car.x = car.z = 1e5; continue }
      const d = Math.hypot(car.x - eye.x, car.z - eye.z)
      // A car without a road looks for one now and then, not in every frame.
      if (car.path ? d > 380 || (car.loose && d > 120) : first || this.r.chance(0.1)) this.place(car, eye, first)
      if (!car.path) continue
      if (car.loose) this.drift(car, dt)
      else this.follow(car, dt, eye, on)
    }
    for (const car of parked) if (car.loose) this.drift(car, dt)
    this.near.length = 0
    for (const list of [cars, parked]) for (const c of list) if (Math.abs(c.x - eye.x) < 26 && Math.abs(c.z - eye.z) < 26) this.near.push(c)
    return this.near
  }

  follow(car, dt, eye, on) {
    const { path } = car, fx = -Math.sin(car.angle), fz = -Math.cos(car.angle), half = car.size[1]
    let gap = 99, rival = 0
    const see = (o, half_) => {
      const dx = o.x - car.x, dz = o.z - car.z, along = dx * fx + dz * fz
      if (along < 0 || along > 42 || Math.abs((o.y ?? 0) - car.y) > 3) return
      // Look along the bend of the lane rather than straight ahead.
      pointOn(path, car.s + along, probe)
      const off = Math.hypot(o.x - probe.x, o.z - probe.z)
      if (off > 1.95 + (o.width || 0)) return
      const g = along - half - half_
      if (g < gap) (gap = g), (rival = (o.vx || 0) * fx + (o.vz || 0) * fz)
    }
    for (const o of this.cars) if (o !== car && Math.abs(o.x - car.x) < 45 && Math.abs(o.z - car.z) < 45) see(o, o.size[1])
    if (on) see(eye, eye.size?.[1] ?? 0.5)
    for (const o of this.also) see(o, o.size[1])
    for (const stop of path.stops) {
      const d = (((stop.s - car.s) % path.length) + path.length) % path.length
      if (d > 45) continue
      const state = light(stop.i, stop.j, stop.ns, this.time)
      if ((state === "stop" || (state === "slow" && d > car.speed * car.speed * 0.13)) && d - half > -1.5 && d - half < gap) (gap = d - half), (rival = 0)
      break
    }
    // Intelligent-driver rule: close up smoothly, keep a time gap, never run into the back of anyone.
    const want = 2.4 + car.speed * 1.05 + Math.max(0, (car.speed * (car.speed - rival)) / 6.2), a = 2.6 * (1 - Math.pow(car.speed / car.pace, 4) - (want / Math.max(gap, 0.4)) ** 2)
    const now = pointOn(path, car.s, probe), ahead = Math.abs(wrap(pointOn(path, car.s + 7, probe2).angle - now.angle))
    const bend = ahead > 0.2 && !path.ring ? 6 : 99
    car.brake = a < -1.2 || (car.speed < 0.4 && gap < 6) ? 1 : 0
    car.speed = Math.max(0, car.speed + Math.max(-9, car.speed > bend ? Math.min(a, -3.2) : a) * dt)
    car.wait = car.speed < 0.2 ? car.wait + dt : 0
    car.horn = car.wait > 3 && on && gap < 5 && Math.hypot(eye.x - car.x, eye.z - car.z) < 11
    car.s = (car.s + car.speed * dt) % path.length
    pointOn(path, car.s, probe)
    // After a knock the car steers back to its lane instead of jumping there.
    const k = car.back > 0 ? 1 - Math.exp(-dt * 2) : 1
    if (car.back > 0) car.back -= dt
    car.x += (probe.x - car.x) * k
    car.z += (probe.z - car.z) * k
    car.y = probe.y
    car.rise = probe.rise
    car.angle += wrap(probe.angle - car.angle) * k
    car.vx = fx * car.speed
    car.vz = fz * car.speed
    car.turned += (car.speed / 0.33) * dt
  }

  /** A car that has been hit slides, scrapes and comes to rest; if it still can, it then drives on. */
  drift(car, dt) {
    const s = Math.sin(car.angle), c = Math.cos(car.angle)
    let u = -car.vx * s - car.vz * c, v = car.vx * c - car.vz * s
    u *= Math.exp(-dt * 0.9)
    v -= Math.sign(v) * Math.min(Math.abs(v), 9 * dt)
    u -= Math.sign(u) * Math.min(Math.abs(u), 2.4 * dt)
    car.spin *= Math.exp(-dt * 2.6)
    car.spin = Math.max(-5, Math.min(5, car.spin))
    car.vx = -s * u + c * v
    car.vz = -c * u - s * v
    car.x += car.vx * dt
    car.z += car.vz * dt
    car.angle += car.spin * dt
    car.speed = u
    car.turned += (u / 0.33) * dt
    solids.touch(car.x, car.z, car.size[0] + 0.3, car.y, (solid, nx, nz, depth) => {
      if (solid.snap !== undefined && solid.snap < 9) return
      car.x += nx * depth
      car.z += nz * depth
      const into = car.vx * nx + car.vz * nz
      if (into < 0) (car.vx -= nx * into * 1.2), (car.vz -= nz * into * 1.2)
    })
    car.brake = 1
    if (Math.hypot(car.vx, car.vz) + Math.abs(car.spin) > 0.25) { car.still = 0; return }
    car.vx = car.vz = car.spin = 0
    car.still += dt
    if (!car.path) { if (car.still > 1) car.loose = 0; return }
    if (car.still < 2.2) return
    let best = 1e9, s_ = 0
    for (let k = -14; k < 15; k++) { pointOn(car.path, car.s + k, probe); const d = Math.hypot(probe.x - car.x, probe.z - car.z); if (d < best) (best = d), (s_ = car.s + k) }
    pointOn(car.path, s_, probe)
    if (best < 2.6 && Math.abs(wrap(probe.angle - car.angle)) < 0.7) (car.loose = 0), (car.s = (s_ + car.path.length) % car.path.length), (car.speed = 0), (car.back = 2)
    else if (car.still > 26) car.path = null
  }
}
const probe = {}, probe2 = {}
