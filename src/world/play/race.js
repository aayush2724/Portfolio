import { ribbons } from "../city/land"
import { AVENUES, BEACH, STREETS } from "../city/plan"
import { free, groundAt, solids, turned } from "./solids"
import { loops, pointOn, sample, smooth } from "./traffic"
import { CORNERING, makeCar, stepCar } from "./vehicle"

// Street races. Each course is a line to follow; the rivals drive it by the same physics as you, and a referee
// keeps the order and the time. Distances along a course are metres from its start line.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const G = 9.81
/** The middle northbound lane of the boulevard. */
const NORTH = 7.6

/** Finds the metre of a path nearest to a spot, between two distances along it. */
function nearest(path, x, z, from = 0, to = path.length) {
  let best = 1e9, s = from
  for (let i = Math.floor(from / path.step); i <= to / path.step; i++) {
    const k = (((i % path.count) + path.count) % path.count) * 4, d = (path.pts[k] - x) ** 2 + (path.pts[k + 2] - z) ** 2
    if (d < best) (best = d), (s = i * path.step)
  }
  return { s, off: Math.sqrt(best) }
}

/**
 * `start` is where the line is, `room` how far a car may stray to either side, `half` how wide a checkpoint is to
 * either side, `edge` where the arrow boards stand, `closes` which roads other traffic has to leave.
 */
function course({ path, start, laps = 1, finish, ...rest }) {
  const zero = nearest(path, ...start).s, total = finish ? nearest(path, ...finish).s - zero : path.length * laps
  const at = (run, out = {}) => pointOn(path, zero + run, out)
  const heading = (run) => at(run).angle
  /** How sharply the line turns: 1 / radius, positive to the left. */
  const bends = Float32Array.from({ length: Math.ceil((finish ? total + 60 : path.length) / 3) }, (_, i) => wrap(heading(i * 3 + 3.5) - heading(i * 3 - 3.5)) / 7)
  const bend = (run) => bends[Math.max(0, Math.floor(run / 3)) % bends.length]
  // A checkpoint about every 140 m, moved out of the bends so it always stands square across the road.
  const gates = []
  for (let k = 1, n = Math.round(total / 140); k < n; k++) {
    let run = (k * total) / n
    while (Math.abs(bend(run)) > 0.012 || Math.abs(bend(run + 9)) > 0.012) run += 3
    if (run < total - 60 && run > (gates.at(-1) ?? 0) + 60) gates.push(run)
  }
  gates.push(total)
  const line = Array.from({ length: Math.ceil(Math.min(total, path.length) / 6) + 1 }, (_, i) => { const p = at(Math.min(i * 6, total)); return [p.x, p.z] })
  return { ...rest, path, zero, laps, total, at, bend, gates: gates.map((run) => ({ run, ...at(run) })), line }
}

const hill = ribbons.find((r) => r.name === "hill").points
/** The road goes on for a little after the finish of a climb; the cars roll out there. */
const TAIL = 62
const [WEST, INNER] = [AVENUES[2], AVENUES[3]], [TOP, MIDDLE, SHORE] = [STREETS[2], STREETS[5], STREETS[BEACH]]
export const COURSES = {
  city: course({
    name: "Downtown circuit", about: "Twelve corners and one very long boulevard", start: [NORTH, 126], laps: 2, room: 3, edge: 10.5, half: 5.4, closes: "town",
    path: smooth([[NORTH, TOP], [WEST, TOP], [WEST, MIDDLE], [INNER, MIDDLE], [INNER, SHORE], [NORTH, SHORE]], 17),
  }),
  bay: course({ name: "Bay loop", about: "Flat out round the ring road and over the bridge", start: [525, -250], room: 4, edge: 6.4, tight: 0.007, gap: 13, lift: 0.95, half: 5.8, closes: "ring", path: loops.at(-2) }),
  hill: course({
    name: "Hill climb", about: "Out of downtown and up the switchbacks to the lookout", start: [NORTH, -215], finish: hill.at(-12).filter((_, i) => i !== 1), room: 2.3, edge: 6.2, half: 4.7, closes: "town", tail: TAIL,
    // The line back down to the start closes the loop and is never driven.
    path: sample([...Array.from({ length: 40 }, (_, i) => { const z = -180 - i * 10, t = clamp((-490 - z) / 70, 0, 1); return [NORTH * (1 - t * t * (3 - 2 * t)), 0, z] }).filter(([, , z]) => z > hill[0][2] - 4), ...hill.slice(2)]),
  }),
}

/** Where car number `i` waits: two by two, the last one is yours. */
export function slot({ at }, i, of = 4) {
  const p = at(-5 - Math.floor((i + (of % 2)) / 2) * 7.5 - (i % 2) * 2.2), side = i % 2 ? 1.75 : -1.75
  return { x: p.x + Math.cos(p.angle) * side, y: p.y, z: p.z - Math.sin(p.angle) * side, angle: p.angle }
}

/**
 * Arrow boards along the outside of every bend: { x, y, z, turn, way }, `way` being 1 for a right-hander. They are
 * solid while a race is on, so a car that runs wide stays on the course.
 */
export function boards(course) {
  if (course.boards) return course.boards
  const { at, bend, total, edge, path, tight = 0.02, gap = 2.8, lift = 0, tail } = course, list = (course.boards = [])
  for (let run = 0; run < Math.min(total, path.length) + (tail ? tail - 8 : 0); run++) {
    const k = bend(run)
    if (Math.abs(k) < tight) continue
    const p = at(run), side = Math.sign(k), s = Math.sin(p.angle), c = Math.cos(p.angle), x = p.x + c * edge * side, z = p.z - s * edge * side
    if (list.some((b) => Math.hypot(b.x - x, b.z - z) < gap && Math.abs(b.y - p.y) < 4)) continue
    const ground = groundAt(x, z, p.y + 1), y = Math.abs(ground.y - p.y) < 1.4 ? ground.y : p.y - 0.1
    // In town they only close off the crossing itself, never the pavement.
    if (!lift && (!free(x, z, 1.2, p.y) || (edge > 10 && ground.kind !== "road"))) continue
    // Turned back across the road, and a little towards whoever is coming.
    list.push({ x, y: y + lift, z, turn: Math.atan2(-c * side + s * 0.55, s * side + c * 0.55), way: -side })
  }
  for (const b of list) b.solid = solids.add({ kind: "board", poly: turned(b.x, b.z, 2.6, 0.5, b.turn), y0: b.y - 1.2, y1: b.y + 1.5, gone: true })
  return list
}
/** Puts the boards of a course on the road, or takes them away. */
export const fence = (course, on) => boards(course).forEach((b) => (b.solid.gone = !on))

/** Minutes, seconds and hundredths. */
export const lapTime = (t) => `${Math.floor(t / 60)}:${(Math.floor(t * 100) / 100 % 60).toFixed(2).padStart(5, "0")}`

/** Lets other cars bump into this one. */
const bodyOf = (car) => ({
  car, size: car.spec.size, mass: car.spec.mass,
  get x() { return car.x }, get y() { return car.y }, get z() { return car.z }, get angle() { return car.angle }, get vx() { return car.vx }, get vz() { return car.vz },
  hit(jx, jz, ox, oz) {
    car.vx += jx / this.mass
    car.vz += jz / this.mass
    car.spin += ((oz * jx - ox * jz) * -0.3) / (this.mass * this.size[1] ** 2)
  },
})

export default class Race {
  /**
   * `rivals` is a list of { name, ride }. They get cars as quick as yours, driven a little less than perfectly.
   * The first is hard to beat, the last waits for you: `ahead` is the lead in metres each is happy with, and
   * `kind` how much of its speed it gives up beyond that.
   */
  constructor(course, me, rivals) {
    this.course = course
    this.time = -3.9
    this.me = { car: me, body: bodyOf(me), base: { power: me.spec.power, top: me.spec.top }, run: -20, off: 0, want: 0, stuck: 0, next: 0, wrong: 0 }
    const { mass, power, top, grip } = me.spec
    this.rivals = rivals.map(({ name, ride }, i) => {
      const car = makeCar(slot(course, i), ride), pace = 0.98 - i * 0.035, base = { power: (power / mass) * car.spec.mass * pace, top: top * pace }
      car.spec = { ...car.spec, ...base, grip: grip * (0.97 - i * 0.015) }
      return { name, ride, car, base, run: -5, off: i % 2 ? 1.75 : -1.75, want: i % 2 ? 1.2 : -1.2, stuck: 0, kind: [0.18, 0.28, 0.36][i % 3], ahead: [4, -8, -24][i % 3] }
    })
    for (const r of this.rivals) r.body = bodyOf(r.car)
    this.sounds = []
  }

  get racing() {
    return this.time >= 0
  }

  /** One frame after the player's own car has moved. */
  step(dt, wet = 0) {
    const { course, me, rivals } = this, before = this.time
    this.time += dt
    for (const [at, hz] of [[-3, 440], [-2, 440], [-1, 440], [0, 880]]) if (before < at && this.time >= at) this.sounds.push({ kind: "beep", hz })
    for (const r of rivals) this.drive(r, dt, wet)

    // The player may go anywhere, but only gets credit up to the next checkpoint.
    const gate = course.gates[me.next]
    if (!gate) return this.drive(me, dt, wet) // over the line, the car rolls out by itself
    const near = nearest(course.path, me.car.x, me.car.z, course.zero + me.run - 40, course.zero + gate.run + 2)
    if (near.off < 22) me.run = Math.min(near.s - course.zero, gate.run)
    if (me.run >= gate.run - 1.5) {
      me.next++
      if (course.gates[me.next]) this.sounds.push({ kind: "gate" })
      else (me.time = this.time), (me.run = course.total), (me.car.spec = { ...me.car.spec })
    }
    const facing = Math.cos(me.car.angle - course.at(me.run).angle)
    me.wrong = this.racing && facing < -0.2 && me.car.speed > 4 ? me.wrong + dt : 0
  }

  /** Someone else at the wheel. */
  drive(r, dt, wet) {
    const { course, rivals, me } = this, { car } = r, v = Math.max(0, car.speed), grip = car.spec.grip * CORNERING * (1 - 0.24 * wet) * G * 0.8
    const near = nearest(course.path, car.x, car.z, course.zero + r.run - 10, course.zero + r.run + 24)
    r.run = near.s - course.zero
    if (r.run >= course.total && r.time === undefined) r.time = this.time
    // The slowest bend within braking distance sets the pace. After the finish everyone slows down and stops.
    let limit = r.time === undefined ? 99 : Math.min(13, Math.sqrt(8 * Math.max(0, course.total + (course.tail ?? 400) - 12 * (r.time > this.me.time) - r.run)))
    for (let d = 1; d < 12 + (v * v) / 12; d += 4) {
      const k = Math.abs(course.bend(r.run + d))
      if (k > 0.003) limit = Math.min(limit, Math.sqrt(grip / k + 13 * Math.max(0, d - 5)))
    }
    // Nobody runs away with it: whoever is far ahead of you eases off, whoever is behind digs deeper.
    const lead = r.run - me.run, k = clamp(1 - lead / 420, 0.8, 1.14)
    car.spec.power = r.base.power * k
    car.spec.top = r.base.top * clamp(1 - lead / 900, 0.88, 1.08)
    if (r !== me && r.time === undefined) limit = Math.min(limit, r.base.top) * (1 - clamp((lead - r.ahead) / 90, -0.05, r.kind))

    // Swing out to pass whoever is slower and in the way.
    const here = course.at(r.run), side = (o) => (o.x - here.x) * Math.cos(here.angle) - (o.z - here.z) * Math.sin(here.angle)
    r.want += (r.want > 0 ? 1 : -1) * Math.max(0, 1 - Math.abs(r.want)) * dt
    for (const o of [me, ...rivals]) {
      if (o === r) continue
      const gap = (o.car.x - car.x) * -Math.sin(here.angle) + (o.car.z - car.z) * -Math.cos(here.angle)
      if (gap < 0 || gap > 8 + v * 0.55 || o.car.speed > v + 1) continue
      const off = side(o.car)
      if (Math.abs(off - r.off) < 2.5) r.want = off > 0 ? off - 2.9 : off + 2.9
      if (gap < 5.5 && Math.abs(off - side(car)) < 1.9) limit = Math.min(limit, r.time === undefined ? Math.max(3, o.car.speed) : o.car.speed)
    }
    r.want = clamp(r.want, -course.room, course.room)
    r.off += clamp(r.want - r.off, -dt * 2.4, dt * 2.4)

    // Steer for a spot on the line ahead.
    const reach = clamp(4.5 + v * 0.42, 6, 27), t = course.at(r.run + reach), dx = t.x + Math.cos(t.angle) * r.off - car.x, dz = t.z - Math.sin(t.angle) * r.off - car.z
    const miss = wrap(Math.atan2(-dx, -dz) - car.angle), wheel = Math.atan((2 * car.spec.wheelbase * Math.sin(miss)) / Math.hypot(dx, dz)), lock = 0.085 + 0.535 * Math.exp(-v / 17)
    const steer = Math.abs(miss) > 1.6 ? Math.sign(miss) : clamp((wheel * 1.2) / lock, -1, 1), gas = v < limit ? 1 : v > limit + 1 ? -1 : 0

    r.gas = this.racing ? gas : 0
    const input = this.racing ? { gas, steer, hand: limit < 0.6, nitro: r !== me && gas > 0 && limit > v + 14 && lead < 15 && v > 15 } : { gas: 0, steer: 0, hand: true, nitro: false }
    stepCar(car, input, dt, { others: [me, ...rivals].filter((o) => o !== r).map((o) => o.body), wet })

    r.stuck = this.racing && r.time === undefined && (v < 2.5 || near.off > 12) ? r.stuck + dt : 0
    if (r.stuck > 2.4) this.put(r, r.run + 4)
  }

  /** Back on the line and rolling. */
  put(r, run) {
    const p = this.course.at(run)
    Object.assign(r.car, { x: p.x, y: p.y, z: p.z, angle: p.angle, vx: -Math.sin(p.angle) * 9, vz: -Math.cos(p.angle) * 9, vy: 0, spin: 0, steer: 0 })
    r.stuck = r.off = 0
    r.resets = (r.resets || 0) + 1
  }

  /** Where you go back to after getting lost: the last checkpoint. */
  spot() {
    const { course, me } = this
    return course.at(me.next ? course.gates[me.next - 1].run : -12)
  }

  /** Everyone in order: finished cars by their time, the others by how far they are. */
  order() {
    const { me, rivals, course } = this
    return [me, ...rivals].sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || Math.min(b.run, course.total) - Math.min(a.run, course.total))
  }

  /** What the dashboard shows. */
  board() {
    const { me, course, time } = this, order = this.order(), length = course.path.length
    return {
      name: course.name, place: order.indexOf(me) + 1, of: order.length, laps: course.laps, lap: Math.min(course.laps, 1 + Math.max(0, Math.floor(me.run / length))),
      time: Math.max(0, me.time ?? time), left: clamp(course.total - me.run, 0, course.total), done: me.next >= course.gates.length, names: order.map((r) => (r === me ? "" : r.name)),
      count: time < -3 ? "" : time < 0 ? String(Math.ceil(-time)) : time < 0.9 ? "Go" : "", wrong: me.wrong > 1.1,
    }
  }

  /** The result once you have finished. Whoever is still out there gets the time they would have made. */
  result() {
    const { me, course, time } = this
    return [me, ...this.rivals]
      .map((r) => ({ name: r.name, ride: r.ride, me: r === me, time: r.time ?? time + (course.total - r.run) / Math.max(18, r.run / Math.max(1, time)) }))
      .sort((a, b) => a.time - b.time)
  }
}
