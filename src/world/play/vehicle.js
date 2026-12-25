import { groundAt, rails, solids } from "./solids"

// How cars move. Metres, seconds, kilograms. A car points along (-sin angle, -cos angle), so angle 0 is north
// and a growing angle turns left. Tyres are modelled by their slip, which is what makes drifting possible.

const G = 9.81
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
const lerp = (a, b, t) => a + (b - a) * t

/** kW, kg, top speed in m/s, grip, and how willing the tail is to step out. `size` is half width and half length. */
const ride = (body, power, mass, top, grip, loose, size, gears = 7) => ({ body, power: power * 1000, mass, top, grip, loose, size, gears, wheelbase: size[1] * 1.18 })
export const RIDES = {
  "Sunset GT": ride("gt", 360, 1450, 80, 1.28, 1, [0.98, 2.25]),
  "Mint Rover": ride("rover", 300, 1980, 62, 1.12, 0.72, [1.0, 2.3], 6),
  "Violet Comet": ride("wedge", 480, 1360, 92, 1.42, 0.86, [1.01, 2.28]),
  "Coast Patrol": ride("rover", 320, 1950, 64, 1.14, 0.75, [1.0, 2.3], 6),
  "Midnight RS": ride("muscle", 440, 1640, 84, 1.24, 1.2, [0.98, 2.4], 6),
  "Coral Cruiser": ride("muscle", 380, 1660, 78, 1.18, 1.12, [0.98, 2.4], 6),
  "Ocean Sprint": ride("gt", 390, 1420, 84, 1.34, 0.95, [0.98, 2.25]),
  "Lilac Wave": ride("wedge", 450, 1380, 90, 1.38, 0.9, [1.01, 2.28]),
}

export const makeCar = (at, name = "Sunset GT") => ({
  name, spec: RIDES[name] || RIDES["Sunset GT"], x: at.x, y: at.y ?? groundAt(at.x, at.z).y, z: at.z, angle: at.angle ?? 0,
  vx: 0, vy: 0, vz: 0, spin: 0, speed: 0, side: 0, steer: 0, gear: 1, rpm: 0.1, shift: 0, nitro: 1, boost: 0, slip: 0, lock: 0, burn: 0, air: 0, fall: 0,
  pitch: 0, roll: 0, sway: { pitch: 0, roll: 0, heave: 0, vp: 0, vr: 0, vh: 0 }, turned: 0, wheel: 0, kind: "road", road: null, hits: [], broken: [], drift: { on: false, time: 0, points: 0 }, brake: 0,
})

/** Grip and drag of each surface. */
const SURFACE = { road: [1, 0], walk: [0.96, 0.1], wood: [0.9, 0.2], grass: [0.66, 0.9], sand: [0.55, 2.4], water: [0.3, 9] }
const GEAR_TOP = [0, 0.17, 0.3, 0.44, 0.58, 0.73, 0.88, 1.06]

/** Reads the pressed keys: { gas, steer, hand, nitro }. */
export const pedals = (keys) => ({ gas: Number(keys.has("w")) - Number(keys.has("s")), steer: Number(keys.has("a")) - Number(keys.has("d")), hand: keys.has("space"), nitro: keys.has("shift") })

const curve = (x, power) => Math.sign(x) * Math.abs(x) ** power
/**
 * Turns the steering of a person into that of a car. A key is either up or down, so it turns a wheel that needs a moment
 * to come round, longer at speed: a tap corrects the line, holding on takes a corner. `feel` is the visitor's own
 * sensitivity: how quickly keys turn the wheel, and how much a half-tilted stick does. Full lock is always within reach,
 * so every corner can be taken at any setting. `help` eases the engine off in bends, because few people lift the throttle.
 */
export function hands(car, input, dt, feel = 1) {
  const aim = curve(input.steer, 1 / feel), back = Math.abs(aim) < Math.abs(car.wheel) || aim * car.wheel < 0
  const rate = back ? 9 : lerp(6.5, 3.4, Math.min(1, Math.abs(car.speed) / 45)) * feel
  car.wheel += clamp(aim - car.wheel, -rate * dt, rate * dt)
  return { ...input, steer: curve(car.wheel, 1.4), help: true }
}

const STEP = 1 / 120
/** Tyres hold sideways better than any real ones, so a street corner can be taken at the speed people arrive with. */
export const CORNERING = 1.5
/**
 * Moves a car by `dt`. `others` are moving bodies: { x, z, vx, vz, angle, size: [halfWidth, halfLength], mass, hit(impulse) }.
 * `wet` is 0 to 1. What happened is left in car.hits and car.broken for sounds, sparks and flying bins.
 */
export function stepCar(car, input, dt, { others = [], wet = 0 } = {}) {
  car.hits.length = car.broken.length = 0
  if (!(dt > 0)) return car // the first frame has no length
  const n = Math.max(1, Math.min(12, Math.round(dt / STEP)))
  for (let i = 0; i < n; i++) step(car, input, dt / n, others, wet)
  score(car, dt)
  return car
}

function step(car, { gas, steer, hand, nitro, help }, dt, others, wet) {
  const { spec, sway } = car, { mass, power, top, wheelbase } = spec
  const s = Math.sin(car.angle), c = Math.cos(car.angle)
  let u = -car.vx * s - car.vz * c, v = car.vx * c - car.vz * s // forward, and sideways to the right
  const pace = Math.abs(u), slide = Math.atan2(v, Math.max(pace, 3))

  // --- controls
  const boosting = nitro && car.nitro > 0.02 && gas > 0 && u > 4 && car.air < 0.3
  car.nitro = clamp(car.nitro + dt * (boosting ? -0.26 : 0.035 + (car.drift.on ? 0.11 : 0)), 0, 1)
  car.boost += ((boosting ? 1 : 0) - car.boost) * (1 - Math.exp(-dt * 7))
  // The faster it goes, the less the front wheels turn. In a slide they may point into it as far as they like.
  const lock = lerp(0.62, 0.085, 1 - Math.exp(-pace / 17)) + Math.min(0.35, Math.abs(slide) * 0.75)
  const aim = steer * lock - clamp(slide, -0.7, 0.7) * (pace > 5 ? 0.62 : 0)
  car.steer += clamp(aim - car.steer, -dt * 3.4, dt * 3.4)

  // --- ground under the four wheels, where they will be at the end of this step
  const front = wheelbase * 0.52, rear = wheelbase - front, track = spec.size[0] * 0.8, x = car.x + car.vx * dt, z = car.z + car.vz * dt
  const under = groundAt(x, z, car.y), kind = (car.kind = under.kind)
  // A wheel over the edge of a bridge hangs in the air instead of reaching for the sea.
  const h = (along, across) => clamp(groundAt(x - s * along + c * across, z - c * along - s * across, car.y).y, under.y - 1.6, under.y + 1.6)
  const fl = h(front, -track), fr = h(front, track), rl = h(-rear, -track), rr = h(-rear, track)
  car.road = under.road
  const level = Math.max((fl + fr + rl + rr) / 4, under.y - 0.12), pitch = Math.atan2((fl + fr - rl - rr) / 2, wheelbase), roll = Math.atan2(((fl + rl - fr - rr) / 2) * Math.cos(pitch), track * 2)
  // How fast the road climbs under the car, how much of that a jump can keep, and how the car would drop without a road.
  const rise = u * Math.tan(pitch), leap = clamp(rise, -9, 9), fall = car.vy - G * 1.25 * dt
  if (car.y + fall * dt > level) {
    // Over a crest or off a kerb: the ground drops away faster than the car can fall.
    car.vy = fall
    car.y += fall * dt
    car.air = car.y > level + 0.06 ? car.air + dt : 0
  } else {
    if (leap - car.vy > 0.6) land(car, level, leap)
    sway.vh -= clamp((level - car.y) / dt - rise, -3, 3) * 0.02
    car.vy = leap
    car.y += rise * dt
    car.y += (level - car.y) * Math.min(1, dt * 30)
    car.air = 0
  }
  if (car.air) car.pitch += clamp(-0.25 - car.pitch, -1, 1) * dt * 0.35
  else {
    car.pitch += (pitch - car.pitch) * Math.min(1, dt * 24)
    car.roll += (roll - car.roll) * Math.min(1, dt * 24)
  }
  const grounded = car.air < 0.05

  // --- tyres
  const [hold, drag] = SURFACE[kind], mu = spec.grip * hold * (1 - 0.24 * wet * (kind === "sand" ? 0 : 1)), load = mass * G + 0.9 * u * u
  const wf = load * 0.5, wr = load * 0.5
  let fx = 0, fy = 0, torque = 0
  car.slip = car.lock = car.burn = 0
  if (grounded) {
    const reverse = gas < 0 && u < 1.2, brakes = gas < 0 && !reverse ? 1 : 0
    let push = 0
    if (gas > 0 && u > -1.5) push = Math.min(mass * 9.2, (power * (1 + 0.75 * car.boost) * (car.shift > 0 ? 0.35 : 1)) / Math.max(pace, 6)) * gas
    else if (gas > 0) push = mass * 9
    else if (reverse) push = u > -11 ? -mass * 4.4 : 0
    const limit = mu * load * 0.84
    // How much more the front wheels ask for than the tyres can give.
    const over = help && !hand && !car.drift.on ? clamp((u * u * Math.abs(Math.tan(car.steer))) / (wheelbase * mu * CORNERING * G) - 0.75, 0, 1) : 0
    push *= 1 - 0.8 * over
    fx -= Math.sign(u) * mass * 4.5 * over * Math.min(1, pace / 12)
    if (Math.abs(push) > limit * 0.97) (car.burn = clamp(Math.abs(push) / limit - 0.97, 0, 1)), (push = Math.sign(push) * limit * 0.97)
    const top_ = top * (1 + 0.24 * car.boost)
    fx += push - (power / (top * top_ * top_)) * u * pace * (1 + 0.6 * car.boost) - Math.sign(u) * mass * (0.12 + drag) * Math.min(1, pace)
    if (brakes) fx -= Math.sign(u) * Math.min(mu * load * 0.98, (mass * pace) / dt)
    else if (!gas) fx -= Math.sign(u) * Math.min(mass * 0.55, (mass * pace) / dt)
    if (hand) (fx -= Math.sign(u) * Math.min(mu * wr * 0.42, (mass * pace) / dt)), (car.lock = 1)
    // Which way each axle is being dragged compared with where its wheels point.
    const w = car.spin, sign = u < 0 ? -1 : 1
    const af = Math.atan2(v - front * w, Math.max(pace, 2.2)) + car.steer * sign, ar = Math.atan2(v + rear * w, Math.max(pace, 2.2))
    const used = clamp(Math.abs(push) / limit, 0, 1), loose = car.drift.on || hand
    const tail = (hand ? 0.3 : loose ? 0.74 : 1.06) * Math.sqrt(1 - 0.42 * used * used * spec.loose) * (loose ? 1 : 1.04)
    const bite = (a, stiff) => -mu * CORNERING * Math.sin(1.45 * Math.atan(stiff * a))
    const front_ = wf * bite(af, 11) * (brakes ? 0.86 : 1), rear_ = wr * tail * bite(ar, loose ? 8 : 12.5)
    fy = front_ * Math.cos(car.steer) + rear_
    fx -= Math.abs(front_ * Math.sin(car.steer)) * 0.35
    torque = -front * front_ * Math.cos(car.steer) + rear * rear_
    car.slip = clamp(Math.abs(ar) * (pace > 3 ? 1 : 0) - 0.09, 0, 1) + car.burn * 0.4 + (hand && pace > 4 ? 0.3 : 0) + (brakes && pace > 12 ? 0.12 : 0)
    // Gravity pulls along the slope.
    fx -= mass * G * Math.sin(car.pitch) * 0.92
    fy += mass * G * Math.sin(car.roll) * 0.4
    car.brake = brakes || hand ? 1 : 0
  } else car.brake = 0
  const inertia = mass * wheelbase * wheelbase * 0.23
  car.spin += (torque / inertia) * dt
  // Damping keeps small slides small, and lets a held drift settle instead of spinning round.
  const calm = grounded ? (hand ? 1 : car.drift.on ? 1.5 : 2.6) + (pace < 6 ? (6 - pace) * 1.6 : 0) : 0.4
  car.spin *= Math.exp(-calm * dt)
  if (car.drift.on && grounded && !hand && pace > 6) {
    // A held drift: steering into it sets how wide the slide is, and the throttle keeps it moving. Letting go of the
    // wheel ends it. The car turns as fast as its path bends, plus whatever is needed to reach the wanted angle.
    const go = Math.hypot(u, v), aim_ = clamp(steer * (0.44 + (steer * slide > 0 ? 0.3 * Math.max(gas, 0) : 0)), -0.78, 0.78), along = (fx * u + fy * v) / go
    if (gas > 0 && along < 0) (fx -= along * 0.82 * (u / go)), (fy -= along * 0.82 * (v / go))
    car.spin += (-fy / (mass * go) + (aim_ - slide) * 3.4 - car.spin) * (1 - Math.exp(-dt * 7))
  } else if (Math.abs(slide) > 0.7 && grounded && pace > 4) car.spin -= Math.sign(slide) * (Math.abs(slide) - 0.7) * 14 * dt
  const ax = fx / mass, ay = fy / mass
  car.vx += (-s * ax + c * ay) * dt
  car.vz += (-c * ax - s * ay) * dt
  if (grounded && pace < 6) {
    // At walking pace tyres simply roll where they point.
    const k = (1 - pace / 6) * Math.min(1, dt * 16), roll_ = (u * Math.tan(car.steer)) / wheelbase
    car.vx -= c * v * k
    car.vz += s * v * k
    car.spin += (roll_ - car.spin) * k
    if (!gas && pace < 0.25) car.vx = car.vz = car.spin = 0
  }
  car.angle += car.spin * dt
  car.x += car.vx * dt
  car.z += car.vz * dt

  // --- the body leans on its springs
  sway.vp += (clamp(-ax * 0.0042, -0.045, 0.045) - sway.pitch) * 130 * dt - sway.vp * 11 * dt
  sway.vr += (clamp(ay * 0.0058, -0.06, 0.06) - sway.roll) * 120 * dt - sway.vr * 10 * dt
  sway.vh += -sway.heave * 190 * dt - sway.vh * 13 * dt
  sway.pitch += sway.vp * dt
  sway.roll += sway.vr * dt
  sway.heave = clamp(sway.heave + sway.vh * dt, -0.09, 0.09)

  collide(car, others)
  const s2 = Math.sin(car.angle), c2 = Math.cos(car.angle)
  u = car.speed = -car.vx * s2 - car.vz * c2
  v = car.side = car.vx * c2 - car.vz * s2
  car.turned += (hand && Math.abs(u) > 1 ? 0.15 : 1) * (u / 0.34) * dt + car.burn * 30 * dt
  gears(car, dt, gas)
}

function land(car, level, leap) {
  const hard = leap - car.vy
  car.sway.vh -= clamp(hard * 0.22, 0, 1.6)
  if (car.air && hard > 3) car.hits.push({ x: car.x, y: level, z: car.z, nx: 0, nz: 0, force: hard * 0.8, landing: true })
  car.fall = hard
}

function gears(car, dt, gas) {
  const { top, gears: count } = car.spec, share = Math.abs(car.speed) / top, stretch = 7 / count
  car.shift = Math.max(0, car.shift - dt)
  const up = GEAR_TOP[Math.min(7, car.gear * stretch) | 0] || 1.06, down = car.gear > 1 ? GEAR_TOP[Math.min(7, (car.gear - 1) * stretch) | 0] : 0
  if (car.speed < -0.5) car.gear = -1
  else if (car.gear < 1) car.gear = 1
  else if (share > up * 0.985 && car.gear < count && car.shift === 0) (car.gear += 1), (car.shift = 0.16)
  else if (car.gear > 1 && share < down * 0.82) car.gear -= 1
  const lo = car.gear <= 1 ? 0 : down * 0.62, aim = car.gear < 0 ? Math.min(0.8, share * 6) : clamp((share - lo) / (up - lo), 0, 1.02)
  const rev = Math.max(0.1 + 0.05 * Math.abs(gas), aim * 0.96, car.burn * 0.9, car.air > 0.1 && gas ? 0.95 : 0)
  car.rpm += (rev - car.rpm) * (1 - Math.exp(-dt * (car.shift ? 22 : 13)))
}

/** Circles that together cover the car, as distances ahead of its middle. */
export const circles = ([w, l]) => [l - w, 0, w - l]
function collide(car, others) {
  const { size, mass } = car.spec, [r, half] = size, inertia = mass * half * half * 0.42
  const s = Math.sin(car.angle), c = Math.cos(car.angle), solo = { mass: Infinity }
  for (const along of circles(size)) {
    const px = () => car.x - s * along, pz = () => car.z - c * along
    solids.touch(px(), pz(), r, car.y, (solid, nx, nz, depth) => {
      const into = -(car.vx * nx + car.vz * nz)
      if (solid.snap !== undefined && Math.hypot(car.vx, car.vz) > solid.snap && into > solid.snap * 0.5) {
        solid.gone = true
        car.broken.push(solid)
        const k = 1 - Math.min(0.2, 0.012 * solid.snap)
        car.vx *= k
        car.vz *= k
        return
      }
      bounce(car, px() - nx * r - car.x, pz() - nz * r - car.z, nx, nz, depth, mass, inertia, solo)
    })
    rails(px(), pz(), r, car.y, (nx, nz, depth) => bounce(car, px() - nx * r - car.x, pz() - nz * r - car.z, nx, nz, depth, mass, inertia, solo))
    for (const o of others) {
      if (Math.abs(o.x - car.x) > 9 || Math.abs(o.z - car.z) > 9 || Math.abs((o.y ?? car.y) - car.y) > 2) continue
      const os = Math.sin(o.angle), oc = Math.cos(o.angle)
      for (const b of o.size[1] > o.size[0] * 1.3 ? circles(o.size) : [0]) {
        const dx = px() - (o.x - os * b), dz = pz() - (o.z - oc * b), d = Math.hypot(dx, dz), depth = r + o.size[0] - d
        if (depth > 0) bounce(car, -dx / (d || 1) * r - s * along, -dz / (d || 1) * r - c * along, dx / (d || 1), dz / (d || 1), depth, mass, inertia, o)
      }
    }
  }
}
function bounce(car, ox, oz, nx, nz, depth, mass, inertia, other) {
  const heavy = other.mass === Infinity, share = heavy ? 1 : other.mass / (other.mass + mass)
  car.x += nx * depth * share
  car.z += nz * depth * share
  const vx = car.vx + car.spin * oz - (other.vx || 0), vz = car.vz - car.spin * ox - (other.vz || 0), vn = vx * nx + vz * nz
  if (vn >= 0) return
  const arm = oz * nx - ox * nz, j = (-(1 + (heavy ? 0.12 : 0.25)) * vn) / (1 / mass + (heavy ? 0 : 1 / other.mass) + (arm * arm) / inertia)
  // Scraping along a wall costs some speed too.
  const tx = -nz, tz = nx, vt = vx * tx + vz * tz, grip = clamp(-vt * mass * 0.5, -j * 0.22, j * 0.22), lever = oz * tx - ox * tz
  car.vx += (nx * j + tx * grip) / mass
  car.vz += (nz * j + tz * grip) / mass
  car.spin = clamp(car.spin + (arm * j + lever * grip) / inertia, -5, 5)
  other.hit?.(-nx * j, -nz * j, ox, oz)
  car.hits.push({ x: car.x + ox, y: car.y + 0.55, z: car.z + oz, nx, nz, force: -vn, slide: Math.abs(vt), soft: !heavy })
}

/** Points for sliding: the longer and the wider, the more. */
function score(car, dt) {
  const d = car.drift, pace = Math.hypot(car.vx, car.vz), angle = Math.abs(Math.atan2(car.side, Math.abs(car.speed)))
  if (car.air < 0.1 && pace > 8 && angle > (d.on ? 0.16 : 0.24) && car.speed > 0) {
    d.on = true
    d.time += dt
    d.idle = 0
    d.points += dt * pace * angle * 14
  } else if (d.on && (d.idle = (d.idle || 0) + dt) > 0.45) (d.on = false), (d.time = d.points = 0)
}

/** Someone on foot. Same keys, no engine. */
export function stepWalk(walker, input, dt, others = []) {
  walker.angle += input.steer * dt * 2.9
  const want = input.gas * (input.gas < 0 ? 1.6 : input.nitro ? 6.4 : 3.1)
  walker.speed += (want - walker.speed) * (1 - Math.exp(-dt * 9))
  const n = Math.max(1, Math.ceil(dt / STEP / 2)), r = 0.34
  for (let i = 0; i < n; i++) {
    const x = walker.x - (Math.sin(walker.angle) * walker.speed * dt) / n, z = walker.z - (Math.cos(walker.angle) * walker.speed * dt) / n, g = groundAt(x, z, walker.y)
    // Too steep to climb, or deep water: stay put.
    if (g.kind === "water" || (g.y > walker.y + 0.62 && g.kind === "grass")) { walker.speed *= 0.5; break }
    walker.x = x
    walker.z = z
    walker.kind = g.kind
    const push = (nx, nz, depth) => { walker.x += nx * depth; walker.z += nz * depth }
    solids.touch(walker.x, walker.z, r, g.y, (_s, nx, nz, depth) => push(nx, nz, depth))
    rails(walker.x, walker.z, r, g.y, push)
    for (const o of others) {
      const os = Math.sin(o.angle), oc = Math.cos(o.angle)
      for (const b of o.size[1] > o.size[0] * 1.3 ? circles(o.size) : [0]) {
        const dx = walker.x - (o.x - os * b), dz = walker.z - (o.z - oc * b), d = Math.hypot(dx, dz)
        if (d < r + o.size[0]) push(dx / (d || 1), dz / (d || 1), r + o.size[0] - d)
      }
    }
  }
  const y = groundAt(walker.x, walker.z, walker.y).y
  walker.y += (y - walker.y) * Math.min(1, dt * 14)
  walker.stride = (walker.stride || 0) + Math.abs(walker.speed) * dt
  return walker
}

/** Boats lean into turns and keep sliding a little, as water lets them. `kind` is "boat" or "jet ski". */
export function stepBoat(boat, input, dt, kind) {
  const jet = kind === "jet ski", top = jet ? 27 : 19, s = Math.sin(boat.angle), c = Math.cos(boat.angle)
  let u = -boat.vx * s - boat.vz * c, v = boat.vx * c - boat.vz * s
  u += (input.gas * top * (input.nitro && input.gas > 0 ? 1.45 : 1) * (input.gas < 0 ? 0.35 : 1) - u) * (1 - Math.exp(-dt * (input.gas ? 0.9 : 0.55)))
  v *= Math.exp(-dt * (jet ? 2.2 : 1.7))
  boat.spin += (input.steer * (jet ? 1.7 : 0.95) * clamp(Math.abs(u) / 7, 0.12, 1) * (u < -0.5 ? -1 : 1) - boat.spin) * (1 - Math.exp(-dt * 3))
  boat.angle += boat.spin * dt
  const x = boat.x + (-s * u + c * v) * dt, z = boat.z + (-c * u - s * v) * dt
  boat.vx = -s * u + c * v
  boat.vz = -c * u - s * v
  boat.speed = u
  if (afloat(x, z)) (boat.x = x), (boat.z = z)
  else if (afloat(x, boat.z)) (boat.x = x), (boat.vz *= -0.2)
  else if (afloat(boat.x, z)) (boat.z = z), (boat.vx *= -0.2)
  else boat.vx = boat.vz = 0
  return boat
}
/** Water deep enough for a boat, clear of the piers and the bridge's feet. */
export function afloat(x, z) {
  if (z < 244 || z > 1150 || Math.abs(x) > 1100) return false
  let ok = groundAt(x, z, -0.9).kind === "water"
  solids.touch(x, z, 1.6, -0.9, () => (ok = false))
  return ok && !(Math.abs(Math.abs(x) - 190) < 9 && Math.abs(z - 396) < 22) && !(Math.abs(x + 150) < 23 && z < 341) && !(Math.abs(x - 215) < 45 && z < 304 && Math.abs(Math.abs(x - 215) - 17) > 9)
}
