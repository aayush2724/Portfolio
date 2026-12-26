import { MathUtils, Mesh, Vector3 } from "three"
import Engine from "../engine"
import Build, { built } from "../gfx/build"
import { G } from "../gfx/shared"
import Mirror from "../gfx/mirror"
import Probe from "../gfx/probe"
import City from "../city/city"
import { LOOKOUT, SEA } from "../city/land"
import { districtAt } from "../city/plan"
import Fleet, { halo, sight } from "../cars/fleet"
import Ride from "../cars/ride"
import Boats from "./boats"
import Chase from "./camera"
import Effects from "./effects"
import Folk, { Crowd, LEGS, LOCKS, OUTFITS, SKINS, STREET, TOPS, dyed, wear } from "./figure"
import Gates from "./gates"
import { shine } from "./lamps"
import Markers from "./markers"
import People from "./people"
import Race, { COURSES } from "./race"
import { groundAt } from "./solids"
import Traffic, { loops, parked as kerbside, pointOn } from "./traffic"
import { circles, hands, makeCar, pedals, stepBoat, stepCar, stepWalk } from "./vehicle"

const { clamp, damp, lerp } = MathUtils
/** How busy the streets are: cars, people, and how often the car's reflections are refreshed (in frames). */
const BUSY = { high: [96, 96, 2], medium: [60, 48, 4], low: [30, 18, 8] }
/** Where the cars are shown before you drive off: the turntable on the hill, at the best time of day. */
export const SHOWROOM = { x: LOOKOUT.x, y: LOOKOUT.y + 0.13, z: LOOKOUT.z, angle: 0.62 }
/** The film and the garage always play at their best hour; the town's own clock waits meanwhile. */
const BEST = { title: 17.72, garage: 18.02 }
/** The middle lane of the ring road towards the setting sun, and how far along it the bridge is highest. */
const BRIDGE = loops.at(-2), CROWN = (() => {
  const p = {}
  let best = 0, off = Infinity
  for (let s = 0; s < BRIDGE.length; s += 2) if (pointOn(BRIDGE, s, p).z > 390 && Math.abs(p.x) < off) (off = Math.abs(p.x)), (best = s)
  return best
})()
const HOST = { character: "Aayush", color: "#273064", accent: "#ffb535", skin: "#c77b4f" }
/** Seconds the camera circles your car after the finish, before the result comes up. */
const LAP_OF_HONOUR = 3.6

export default class Game {
  /** `places` are the stops { name, x, z, color, big }, `stars` the things to collect { x, y, z }. */
  constructor(renderer, tier, { places = [], stars = [] } = {}) {
    this.engine = new Engine(renderer, tier)
    this.busy = BUSY[tier]
    this.places = places
    this.stars = stars
    this.chase = new Chase(this.engine.camera)
    this.hour = 16.6
    this.wet = 0.62
    this.rain = 0
    this.storm = false
    this.spell = 0 // seconds since the weather last changed
    this.scale = this.engine.tier.scale
    G.uStage.value.set(LOOKOUT.x, LOOKOUT.y, LOOKOUT.z, 0)
    this.slow = { time: 0, frames: 0, bad: 0, before: 0 }
    this.fade = 1
    this.clock = 0
    this.actors = {}
    this.rides = [] // the cars you race against
    this.sounds = []
    /** Everything the dashboard and the sounds need, refreshed every frame. */
    this.gauge = { mode: "title", speed: 0, share: 0, gear: 1, rpm: 0, gas: 0, nitro: 1, boost: 0, slip: 0, drift: 0, x: 0, y: 0, z: 0, angle: 0, view: 0, hour: this.hour, rain: 0, wet: 0, wind: 0, kind: "road", area: "", sounds: this.sounds }
  }

  /** Builds the world in small steps so the page stays responsive. `report(share, what)` moves the loading bar. */
  async load(report = () => {}, alive = () => true, ride = "Sunset GT") {
    const { engine, busy } = this, { renderer } = engine
    let last = performance.now()
    const rest = async (share, what) => {
      if (performance.now() - last > 10) {
        report(share, what)
        await new Promise((go) => setTimeout(go))
        last = performance.now()
      }
      if (!alive()) throw new Stopped()
    }
    await engine.load()
    await rest(0.08, "Mixing concrete")
    ;[1, 3].forEach((l) => engine.sky.dome.layers.enable(l))
    this.city = new City(engine)
    for (const share of this.city.build()) await rest(0.08 + share * 0.5, "Raising the skyline")
    const { city } = this
    this.effects = new Effects(engine, city)
    this.markers = new Markers(engine, this.places, this.stars)
    await rest(0.6, "Rolling out the cars")
    this.fleet = new Fleet(engine)
    await rest(0.64, "Rolling out the cars")
    this.choose(ride) // the film opens with it
    this.boats = new Boats(engine)
    await rest(0.7, "Waking the neighbours")
    this.crowds = []
    for (const { look } of STREET) {
      this.crowds.push(new Folk(engine, 40, look))
      await rest(0.72, "Waking the neighbours")
    }
    this.actor(HOST) // drivers share most of its parts, so choosing one is quick
    this.traffic = new Traffic(busy[0])
    this.people = new People(busy[1])
    for (const p of this.people.list) {
      const [a, b, c, d, e] = p.look, pick = (list, k) => list[Math.floor(k * list.length)]
      let left = a
      p.crowd = this.crowds[STREET.findIndex(({ share }) => (left -= share) <= 0)] || this.crowds[0]
      p.wear = wear(pick(SKINS, b), pick(LOCKS, c), pick(TOPS, d), pick(LEGS, e), pick(TOPS, (d * 7.3) % 1))
      p.tall = 0.93 + 0.11 * ((b * 7) % 1)
    }
    this.probe = new Probe(renderer, engine.scene, !engine.tier.reflect)
    engine.before.push((mark) => {
      if (!this.shown || (!this.seeAll && engine.shadows.frame % busy[2] !== 1)) return
      mark("probe")
      this.ride.show(false)
      this.probe.update(this.middle, this.seeAll)
      this.ride.show(true)
      this.seeAll = false
    })
    if (engine.tier.reflect) {
      this.mirror = new Mirror(renderer, engine.scene, engine.tier.reflect)
      if (this.width) this.mirror.setSize(this.width, this.height)
      engine.before.push((mark) => {
        const sea = engine.camera.position.z > 196 && this.level < 0.5
        if (!sea && G.uWet.value < 0.3) return this.mirror.off()
        // It takes turns with the probe and the middle ring of shadows, which spreads the work over two frames.
        if (engine.shadows.frame % 2 && G.uReflectOn.value) return
        mark("mirror")
        this.mirror.update(engine.camera, sea ? SEA : this.level)
      })
    }
    this.middle = new Vector3()
    this.level = 0
    this.studio()
    await this.warm(report)
    if (!alive()) throw new Stopped()
    engine.setTime(this.hour, true)
    this.ready = true
  }

  /** Soft boxes round the turntable. Only the car's paint sees them, as in a photo studio. */
  studio() {
    const b = new Build().paint("#fff2e2", { glow: 0.86 }), { x, y, z } = SHOWROOM
    b.move(x, y, z).box(0, 5.2, 0.4, 2.6, 0.05, 7.5).box(-5.4, 5, 0, 0.9, 0.05, 9).box(5.4, 5, 0, 0.9, 0.05, 9)
    b.box(0, 1.5, -9.5, 11, 1.6, 0.05).paint("#ffd9b0", { glow: 0.72 }).box(-9.5, 0.9, -1, 0.05, 2.4, 6).paint("#cfe2ff", { glow: 0.72 }).box(9.5, 0.9, -1, 0.05, 2.4, 6)
    this.boxes = new Mesh(b.geometry(), built({ side: 2 }))
    this.boxes.matrixAutoUpdate = this.boxes.visible = false
    this.boxes.layers.set(2)
    this.engine.scene.add(this.boxes)
  }

  /** Lets the graphics driver compile every shader in the background instead of freezing the first frame. */
  async warm(report) {
    const { engine } = this, { renderer } = engine
    report(0.8, "Painting the sky")
    if (!engine.pipeline.scene) engine.setSize(64, 64)
    renderer.setRenderTarget(engine.pipeline.scene)
    await Promise.all([engine.scene, engine.fx, engine.shadows.scene].map((scene) => renderer.compileAsync(scene, engine.camera)))
    report(0.97, "Turning on the lights")
  }

  setSize(width, height) {
    this.width = width
    this.height = height
    this.engine.setSize(width, height, this.scale)
    this.mirror?.setSize(width, height)
    this.redraw = 4
  }

  /** Jumps to another time of day. */
  setHour(hour) {
    this.hour = hour
    this.engine.setTime(hour, true)
    this.city.setClock(hour)
    this.redraw = 4
  }

  setRain(on) {
    this.storm = on
    this.spell = 0
  }

  /** The chosen car. Bodies are kept, so changing back is instant. */
  choose(name) {
    if (this.ride?.name === name) return
    this.ride?.dispose()
    this.ride = new Ride(this.engine, name)
    this.seeAll = true
  }

  actor({ character }) {
    return (this.actors[character] ??= new Crowd(this.engine, 1, { ...OUTFITS[character], detail: 2 }, { cast: 2 }))
  }

  /** What someone wears, from the colours of their outfit. */
  dress(person) {
    if (this.wardrobe?.person !== person) {
      const { cut, shorts } = OUTFITS[person.character], legs = cut === "suit" ? person.color : shorts ? person.accent : "#22262f"
      this.wardrobe = { person, wear: wear(person.skin, person.hairColor || "#1a1311", dyed(person.color), dyed(legs), dyed(person.accent, 0.5)) }
    }
    return this.wardrobe.wear
  }

  /** Puts the player where the page says they are: a new game, a trip on the map, or getting in and out. */
  place(mode, s) {
    const at = s.car.current
    this.choose(s.driver.ride)
    if (mode === "garage") {
      this.renew(SHOWROOM, s)
      this.chase.look = { x: 0, y: 0, idle: 0 }
    } else if (mode === "car") {
      if (!this.me || this.me.name !== s.driver.ride || Math.hypot(this.me.x - at.x, this.me.z - at.z) > 0.5) this.renew(at, s)
    } else if (s.parked || s.shoreCar) {
      const spot = s.parked || s.shoreCar
      if (!this.me || this.me.name !== s.driver.ride || Math.hypot(this.me.x - spot.x, this.me.z - spot.z) > 0.5) this.renew(spot, s)
      Object.assign(this.me, { vx: 0, vz: 0, spin: 0, speed: 0, side: 0, boost: 0, slip: 0, brake: 0, steer: 0 })
      this.me.drift.on = false
    }
    if (mode === "walk") this.walker = { x: at.x, z: at.z, y: at.y ?? groundAt(at.x, at.z).y, angle: at.angle, speed: 0, stride: 0 }
    if (mode === "boat") this.boat = { x: at.x, z: at.z, y: SEA, angle: at.angle, vx: 0, vz: 0, spin: 0, speed: 0 }
    if (mode !== this.mode && (BEST[mode] || BEST[this.mode])) {
      if (!BEST[this.mode]) this.townHour = this.hour
      this.setHour(BEST[mode] ?? this.townHour)
      this.cutTo()
    }
    const you = this.you(mode)
    if (you && mode !== "garage" && (mode !== this.mode || !this.eye || Math.hypot(this.eye.x - you.x, this.eye.z - you.z) > 25)) {
      if (this.eye && Math.hypot(this.eye.x - you.x, this.eye.z - you.z) > 25) this.cutTo()
      this.chase.snap(you)
    }
    if (mode === "title") {
      this.renew({ x: 0, y: 31, z: 400 }, s)
      this.chase.time = 0
      this.chase.shot = -1
    }
    this.mode = mode
    this.seat = at
    this.parkedAt = s.parked
    this.seeAll = true
  }

  /** The car as it left the factory. */
  renew(at, { driver }) {
    this.me = makeCar(at, driver.ride)
    this.ride.marks.mend()
  }

  /** A hard cut: hide it behind a short fade, and refill the streets around the new place. */
  cutTo() {
    this.fade = 1
    this.engine.pipeline.fresh = this.engine.allShadows = true
    this.traffic.ready = this.people.ready = false
    this.traffic.cars.forEach((c) => (c.path = null))
    this.people.list.forEach((p) => (p.block = null))
  }

  /** Puts a race on the road, or clears it away. `entry` is { id, rivals: [{ name, ride }] } or null. */
  async enter(entry) {
    const { engine } = this
    this.entry = entry
    this.race = this.waiting = null
    this.gauge.race = this.gauge.gates = this.gauge.rival = this.gauge.result = null
    this.rides.splice(0).forEach((r) => r.dispose())
    this.gates?.show(null)
    this.after = 0
    this.told = false
    if (!entry) return
    // The cars take a moment to build. The page shows the name of the race meanwhile.
    this.waiting = "dark"
    const race = new Race(COURSES[entry.id], this.me, entry.rivals)
    for (const r of race.rivals) {
      await new Promise((go) => setTimeout(go, 40))
      if (this.entry !== entry || this.gone) return
      r.look = new Ride(engine, r.ride, { cell: 0.04, owner: r.name.toUpperCase() })
      this.rides.push(r.look)
    }
    this.gates ??= new Gates(engine)
    this.gates.show(race.course)
    engine.renderer.setRenderTarget(engine.pipeline.scene)
    await Promise.all([engine.scene, engine.fx, engine.shadows.scene].map((scene) => engine.renderer.compileAsync(scene, engine.camera)))
    if (this.entry !== entry || this.gone) return
    this.race = race
    this.waiting = null
    this.cutTo()
  }

  you(mode = this.mode) {
    return { car: this.me, walk: this.walker, boat: this.boat }[mode]
  }

  /** Puts the car back on the nearest lane, repaired and facing the right way. */
  rescue() {
    if (this.mode !== "car" || this.waiting) return
    let best = 1e9, to = this.race?.spot()
    if (!to)
      for (const path of loops)
        for (let s = 0; s < path.length; s += 6) {
          const p = pointOn(path, s, {}), d = Math.hypot(p.x - this.me.x, p.z - this.me.z, (p.y - this.me.y) * 2)
          if (d < best) (best = d), (to = p)
        }
    Object.assign(this.seat, { x: to.x, z: to.z, y: to.y, angle: to.angle, speed: 0 })
    Object.assign(this.me, makeCar(this.seat, this.me.name))
    this.ride.marks.mend()
    this.chase.snap(this.me)
    this.fade = 1
    this.engine.pipeline.fresh = true
  }

  read(keys, dt, look) {
    const input = pedals(keys), p = [...(navigator.getGamepads?.() || [])].find((g) => g?.connected && g.mapping === "standard")
    if (!p) return input
    const [x, , rx, ry] = p.axes, go = p.buttons[7].value - p.buttons[6].value, on = (i) => p.buttons[i].pressed
    if (Math.abs(x) > 0.12) input.steer = -x
    if (Math.abs(go) > 0.05) input.gas = go
    input.hand ||= on(0)
    input.nitro ||= on(2) || on(5)
    if (Math.abs(rx) + Math.abs(ry) > 0.25) this.chase.glance(rx * dt * 2.6 * look, ry * dt * 1.2 * look)
    if (on(3) && !this.held) this.chase.next()
    this.held = on(3)
    return input
  }

  /**
   * One frame. `s` holds what the page knows: { playing, garage, vessel, parked, shoreCar, paused, car, keys, driver, near, found, goal, turn, still, race }.
   */
  step(raw, s) {
    const { engine, chase, effects, gauge } = this, won = this.race?.me.time !== undefined
    // Crossing the line plays in slow motion for a moment.
    const dt = Math.min(raw, 1 / 14) * (won && this.after < 1.2 ? 0.3 : 1)
    const mode = s.garage ? "garage" : !s.playing ? "title" : s.vessel ? "boat" : s.parked ? "walk" : "car"
    if (mode !== this.mode || (s.playing && !s.garage && (s.car.current !== this.seat || s.parked !== this.parkedAt)) || this.ride?.name !== s.driver.ride) this.place(mode, s)
    if ((s.race || null) !== (this.entry || null)) this.enter(s.race || null)
    if (this.waiting) {
      if (this.waiting === "dark") { engine.pipeline.fx.fade = 1; engine.render(0); this.waiting = "still" }
      return gauge
    }
    if (s.paused && mode !== "garage") {
      // The picture stays while a panel is open; only a resize or a new sky needs fresh frames.
      if (this.redraw > 0) { this.redraw--; engine.render(0) }
      return gauge
    }
    this.clock += dt
    chase.calm = s.still
    this.weather(dt)
    const { traffic, people, race } = this, time = G.uTime.value, input = mode === "title" || mode === "garage" ? { gas: 0, steer: 0 } : this.read(s.keys.current, dt, s.feel.look), you = this.you(mode)

    // --- movement
    const near = [...(this.bodies || []), ...(race ? race.rivals.map((r) => r.body) : [])]
    if (mode === "walk" || mode === "boat") input.steer *= s.feel.steer
    if (mode === "car") {
      const { me } = this, wet = G.uWet.value, held = race && !race.racing
      // On the grid the handbrake is on, but the engine may be revved.
      if (!won) stepCar(me, hands(me, held ? { gas: 0, steer: input.steer, hand: true } : input, dt, s.feel.steer), dt, { others: near, wet })
      if (held && input.gas > 0) me.rpm = damp(me.rpm, 0.7 + 0.1 * Math.sin(this.clock * 11), 40, dt)
      race?.step(dt, wet)
      if (me.kind === "water" && me.y < SEA - 0.7) { this.sounds.push({ kind: "splash" }); this.rescue() }
      this.trouble(me, dt)
      for (const r of race?.rivals || []) this.trouble(r.car, dt, r.name, clamp(1 - Math.hypot(r.car.x - me.x, r.car.z - me.z) / 60, 0, 1), r.look)
      if (race) this.referee(race, raw, chase)
    } else if (mode === "walk") stepWalk(this.walker, input, dt, [...near, this.parkedBody()])
    else if (mode === "boat") stepBoat(this.boat, input, dt, s.vessel)
    if (you) Object.assign(s.car.current, { x: you.x, y: you.y, z: you.z, angle: you.angle, speed: you.speed })

    // --- camera
    let dark = 0
    this.onFilm = false
    if (mode === "garage") {
      this.me.angle = SHOWROOM.angle + s.turn
      chase.show(dt, SHOWROOM, Math.PI, { far: engine.camera.aspect > 1 ? 7.9 : 10.5, high: 1.35, side: engine.camera.aspect > 1.1 ? 0.4 : 0, lens: 38 })
    }
    else if (mode === "title") {
      dark = chase.film(dt, s.still, (from, t) => {
        const { me } = this, at = pointOn(BRIDGE, CROWN - from + t * 27, {})
        Object.assign(me, { x: at.x, y: at.y, z: at.z, angle: at.angle, pitch: at.rise, vx: -Math.sin(at.angle) * 27, vz: -Math.cos(at.angle) * 27, turned: me.turned + (s.still ? 0 : 27 / 0.34) * dt })
        this.onFilm = true
        return me
      })
      if (chase.cut) { this.cutTo(); this.fade = 0; chase.cut = false }
    } else chase.follow(dt, mode, mode === "car" ? this.me : you)
    engine.camera.updateMatrixWorld()
    const { camera } = engine

    // --- the rest of the town
    const eye = you ? Object.assign((this.eye ??= {}), { x: you.x, y: you.y, z: you.z, angle: you.angle, vx: you.vx || 0, vz: you.vz || 0, size: mode === "car" ? this.me.spec.size : [0.35, 0.35] }) : Object.assign((this.eye ??= {}), { x: camera.position.x, y: 0, z: camera.position.z, angle: chase.yaw, vx: 0, vz: 0, size: [0, 0] })
    if (mode === "title") { const f = camera.matrixWorld.elements; Object.assign(eye, { x: eye.x - f[8] * 130, z: eye.z - f[10] * 130, angle: Math.atan2(f[8], f[10]) }) }
    if (mode === "garage") Object.assign(eye, { x: this.me.x, z: this.me.z, angle: Math.PI })
    traffic.also = mode === "walk" || mode === "garage" ? [this.parkedBody()] : []
    traffic.closed = this.onFilm ? "ring" : race ? race.course.closes : "" // nobody else on the bridge while the car is being filmed
    const cars = traffic.step(dt, eye, time, mode === "car" || mode === "walk"), racers = race ? race.rivals.map((r) => r.car) : []
    people.step(dt, eye, mode === "car" ? [this.me, ...racers, ...cars] : cars)
    if (mode === "car") [this.me, ...racers].forEach((c) => this.clear(c))
    this.bodies = cars
    for (const c of cars) if (c.horn && !c.honked) this.sounds.push({ kind: "horn" })
    for (const c of cars) c.honked = c.horn

    // --- drawing
    const glow = (...a) => effects.glow(...a)
    const shown = (this.shown = (mode !== "title" || this.onFilm) && !!this.ride)
    this.ride?.show(shown)
    if (shown) {
      const beam = mode === "car" || mode === "title"
      this.ride.update(this.me, { beam })
      if (mode === "car") this.exhaust(this.me, this.ride)
      if (!beam) G.uHead.value = G.uTail.value = 0
      this.middle.set(this.me.x, this.me.y + 0.75, this.me.z)
    } else {
      G.uHead.value = G.uTail.value = 0
      G.uCubeAt.value.w = 0
    }
    for (const r of race?.rivals || []) {
      r.look.update(r.car, { beam: false })
      this.exhaust(r.car, r.look)
      halo(r.car, r.car.spec.size, camera.position, glow)
    }
    this.fleet.update([traffic.cars, kerbside], glow)
    engine.pipeline.setRides([...(shown && (mode === "car" || mode === "title") ? [this.ride] : []), ...this.rides, ...this.fleet.close])
    if (race) this.gates.update(race)
    this.boats.update(dt, time, this.eye, this.boat, mode === "boat" ? s.vessel : undefined)
    if (mode === "boat") this.wash(s.vessel, dt)
    this.folk(mode, s)
    shine(camera, time, glow)
    this.markers.update(time, eye, s.found, s.goal, glow, mode !== "title" && mode !== "garage" && !race)
    effects.update(dt, chase.vel)
    this.city.update()

    // --- picture
    this.fade = damp(this.fade, 0, 5, dt)
    const fx = engine.pipeline.fx, boost = mode === "car" ? this.me.boost : 0
    fx.fade = clamp(Math.max(this.fade, dark), 0, 1)
    fx.aberration = boost * 0.005 + chase.shake * 0.01
    this.level = you ? Math.max(0, you.y) : 0
    this.boxes.visible = mode === "garage"
    G.uStage.value.w = Math.hypot(eye.x - LOOKOUT.x, eye.z - LOOKOUT.z) < 300 ? 17 : 0
    G.uStageCol.value.setRGB(1, 0.84, 0.66).multiplyScalar(mode === "garage" ? 1.9 : 1.1 * G.uNight.value)
    if (mode === "car" && this.me.kind !== "road" && this.me.kind !== "walk") this.level = 0
    if (you || mode === "garage") engine.focus.set((you || this.me).x, (you || this.me).y, (you || this.me).z)
    else engine.focus.copy(camera.position).addScaledVector(this.ahead ??= new Vector3(), 0)
    engine.render(dt, s.mark)
    this.pace(raw)

    Object.assign(gauge, { mode, input, voice: mode === "boat" ? s.vessel : this.me?.spec.body, sea: clamp(1 - (236 - eye.z) / 130, 0, 1), speed: you ? Math.abs(you.speed) * 3.6 : 0, x: eye.x, y: eye.y ?? 0, z: eye.z, angle: eye.angle, view: chase.yaw + chase.look.x, hour: this.hour, rain: this.rain, wet: this.wet, area: districtAt(eye.x, eye.z) })
    if (mode === "car") {
      const c = this.me
      Object.assign(gauge, { share: Math.abs(c.speed) / c.spec.top, gear: c.gear, rpm: c.rpm, gas: input.gas, nitro: c.nitro, boost: c.boost, slip: c.air > 0.1 ? 0 : c.slip, kind: c.kind, wind: Math.min(1, Math.hypot(c.vx, c.vz) / 70), drift: c.drift.on ? c.drift.points : 0, driftOn: c.drift.on })
    } else Object.assign(gauge, { slip: 0, boost: 0, drift: 0, driftOn: false, gas: input.gas, rpm: mode === "boat" ? 0.15 + Math.min(0.8, Math.abs(you.speed) / 28) : 0, kind: mode === "boat" ? "water" : you?.kind || "road", wind: mode === "boat" ? Math.abs(you.speed) / 60 : 0 })
    return gauge
  }

  /** What the dashboard and the camera make of a race. */
  referee(race, raw, chase) {
    const { gauge, me } = this, { time } = race, next = race.course.gates[race.me.next]
    // While the lights count down the camera swings round from the front of the car, on the side of the road rather
    // than of the trees. After the finish it circles the car.
    if (time < -0.4 && !chase.calm) { const k = 1 - MathUtils.smoothstep(time, -3.9, -1); Object.assign(chase.look, { x: -2.7 * k, y: 0.1 * k, idle: 0 }) }
    if (race.me.time !== undefined) {
      this.after += raw
      if (!chase.calm) Object.assign(chase.look, { x: Math.min(2.5, this.after * 0.85), y: 0.02 * this.after, idle: 0 })
      if (this.after > LAP_OF_HONOUR && !this.told) (this.told = true), (gauge.result = race.result())
    }
    this.sounds.push(...race.sounds.splice(0))
    const close = race.rivals.reduce((a, b) => (Math.hypot(a.car.x - me.x, a.car.z - me.z) < Math.hypot(b.car.x - me.x, b.car.z - me.z) ? a : b)), { car } = close
    gauge.race = race.board()
    gauge.gates = { path: race.course.line, next, rivals: race.rivals.map((r) => r.car) }
    gauge.rival = { body: car.spec.body, rpm: race.racing ? car.rpm : 0.35 + 0.25 * Math.abs(Math.sin(this.clock * 3)), gas: race.racing ? close.gas : 1, boost: car.boost, near: clamp(1 - Math.hypot(car.x - me.x, car.z - me.z) / 45, 0, 1) }
  }

  /** The player's own car while nobody sits in it: something to walk round. */
  parkedBody() {
    const { me } = this
    return { x: me.x, y: me.y, z: me.z, angle: me.angle, vx: 0, vz: 0, size: me.spec.size, mass: me.spec.mass }
  }

  /** The sun moves, clouds gather, streets get wet and dry again. */
  weather(dt) {
    const { engine } = this, night = G.uNight.value
    if (!BEST[this.mode]) this.hour = (this.hour + (dt / 120) * (this.hour > 20 || this.hour < 5 ? 1.8 : 1)) % 24
    this.spell += dt
    if (this.spell > (this.storm ? 80 : 230)) this.setRain(!this.storm)
    this.rain = damp(this.rain, this.storm && this.spell > 6 ? 1 : 0, 0.3, dt)
    this.wet = clamp(this.wet + (this.rain > 0.15 ? dt / 14 : -dt / 160), 0.24 + 0.2 * night, 1)
    G.uRain.value = this.rain < 0.02 ? 0 : this.rain
    G.uWet.value = this.wet
    G.uFog.value.x = lerp(0.0006, 0.0021, this.rain)
    engine.sky.cover = damp(engine.sky.cover, this.storm ? 0.8 : 0.52 + 0.07 * Math.exp(-((this.hour - 18) ** 2)), 0.12, dt) // the evening gets the most to set alight
    engine.sky.veil = damp(engine.sky.veil, this.storm ? 1 : 0, 0.16, dt)
    // The sun moves in small steps: shadows would shimmer if it crept every frame.
    this.tick = (this.tick || 0) + 1
    if (this.tick % 20 === 0) { engine.setTime(this.hour); this.city.setClock(this.hour) }
  }

  /** Smoke, sparks, tyre marks and whatever got knocked over. `loud` is how well you can hear this car. */
  trouble(car, dt, id = "me", loud = 1, ride = this.ride) {
    const { effects, sounds } = this, s = Math.sin(car.angle), c = Math.cos(car.angle), pace = Math.hypot(car.vx, car.vz), soft = car.kind === "grass" || car.kind === "sand"
    const { wheelbase, size } = car.spec, track = size[0] * 0.8, wet = G.uWet.value, lift = Math.sin(car.pitch), tip = Math.sin(car.roll), spots = []
    for (let i = 0; i < 4; i++) {
      const front = i < 2, along = wheelbase * (front ? 0.52 : -0.48), across = i % 2 ? track : -track
      const x = car.x - s * along + c * across, z = car.z - c * along - s * across, y = car.y + along * lift - across * tip
      if (!front) spots.push([x, y, z])
      const rub = car.air > 0.05 || car.kind === "water" || car.kind === "wood" ? 0 : soft ? Math.min(0.75, pace / 16) : clamp((front ? (car.brake && pace > 11 ? 0.16 : 0) : car.slip) * 1.5 - 0.1, 0, 1) * (1 - 0.5 * wet)
      effects.rub(id + i, x, y, z, c, -s, rub, 0.12, soft)
    }
    if (car.air < 0.05 && car.kind !== "water") {
      const [kind, rate, power] = soft ? [car.kind === "sand" ? "sand" : "dust", pace > 4 ? pace * 1.1 + car.slip * 30 : 0, 1] : car.slip > 0.2 && wet < 0.75 ? ["smoke", 16 + car.slip * 46, clamp(car.slip * 1.5, 0.35, 1.2) * (1 - wet * 0.55)] : wet > 0.35 && pace > 9 ? ["spray", pace * 0.95 * wet, clamp(pace / 34, 0.3, 1)] : ["", 0]
      car.puffs = rate && loud > 0 ? (car.puffs || 0) + dt * rate : 0
      for (; car.puffs >= 1; car.puffs--) {
        const [x, y, z] = spots[Math.floor(Math.random() * 2)]
        effects.puff(x + s * 0.3, y + 0.14, z + c * 0.3, kind, { power, vx: car.vx * 0.32 + s * 1.2, vz: car.vz * 0.32 + c * 1.2, vy: kind === "spray" ? 1.5 : 0.7 })
      }
    }
    ride.marks.dust(dt * (soft && pace > 4 ? 0.05 : -0.03 * this.rain))
    let worst = null
    for (const h of car.hits) if (!worst || h.force > worst.force) worst = h
    if (worst?.landing) {
      if (loud > 0.2) sounds.push({ kind: "land", force: worst.force * loud })
      for (const [x, y, z] of spots) for (let k = 0; k < 4; k++) effects.puff(x, y + 0.1, z, wet > 0.5 ? "spray" : "dust", { power: 0.7, vx: car.vx * 0.3, vz: car.vz * 0.3 })
    } else if (worst) {
      ride.marks.hit(car, worst)
      if (worst.force > 1.2 && loud > 0.2) sounds.push({ kind: "crash", force: worst.force * loud })
      const n = Math.min(14, Math.floor(worst.force * 1.3) + (worst.slide > 5 && !worst.soft ? 2 : 0))
      for (let k = 0; k < n; k++) effects.spark(worst.x, worst.y - Math.random() * 0.3, worst.z, worst.nx * 2 + car.vx * 0.55 + (Math.random() - 0.5) * 5, 0.8 + Math.random() * 3.4, worst.nz * 2 + car.vz * 0.55 + (Math.random() - 0.5) * 5)
    }
    for (const solid of car.broken) {
      effects.knock(solid, car.vx, car.vz)
      if (loud > 0.2) sounds.push({ kind: "knock", what: solid.kind })
    }
  }

  /** Drawn once the car has moved, so the fire stays on its pipes at any speed. */
  exhaust({ boost, shift, rpm, gear, angle }, ride) {
    const pop = boost <= 0.25
    if (pop && !(shift > 0.12 && rpm > 0.7 && gear > 1)) return
    for (const at of ride.pipes()) this.effects.flame(at, Math.sin(angle), Math.cos(angle), pop ? 0.6 : boost, pop)
  }

  /** Spray from a boat's bow and stern. */
  wash(kind, dt) {
    const { boat, effects } = this, pace = Math.abs(boat.speed), s = Math.sin(boat.angle), c = Math.cos(boat.angle), bow = kind === "boat" ? 1.6 : 0.7, wide = kind === "boat" ? 0.95 : 0.5
    boat.puffs = pace > 5 ? (boat.puffs || 0) + dt * pace * 2.2 : 0
    for (; boat.puffs >= 1; boat.puffs--) {
      const side = Math.random() < 0.5 ? 1 : -1, stern = Math.random() < 0.45, along = stern ? -bow * 1.7 : bow
      effects.puff(boat.x - s * along + c * side * wide * (stern ? 0.4 : 1), SEA + 0.2, boat.z - c * along - s * side * wide * (stern ? 0.4 : 1), "foam", { power: clamp(pace / 22, 0.3, 0.9), vx: boat.vx * 0.35 + c * side * (stern ? 0.6 : 3), vz: boat.vz * 0.35 - s * side * (stern ? 0.6 : 3), vy: stern ? 2.6 : 2 })
    }
  }

  /** Nobody gets run over: anyone still in the way at the last moment is moved aside. */
  clear(car) {
    const [r] = car.spec.size, s = Math.sin(car.angle), c = Math.cos(car.angle)
    for (const p of this.people.near)
      for (const along of circles(car.spec.size)) {
        const dx = p.x - (car.x - s * along), dz = p.z - (car.z - c * along), d = Math.hypot(dx, dz), deep = r + 0.42 - d
        if (deep <= 0) continue
        p.ox += (dx / (d || 1)) * deep
        p.oz += (dz / (d || 1)) * deep
        p.x += (dx / (d || 1)) * deep
        p.z += (dz / (d || 1)) * deep
      }
  }

  /** Draws everyone on foot, the player's own figure and the host waiting at a stop. */
  folk(mode, s) {
    const { camera } = this.engine, { x: cx, z: cz } = camera.position, look = camera.matrixWorld.elements, seen = sight(camera)
    const all = [...this.crowds, ...Object.values(this.actors)]
    all.forEach((c) => c.begin())
    for (const p of this.people.list) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz)
      if (d > 140 || (d > 12 && dx * look[8] + dz * look[10] > -d * seen)) continue
      p.crowd.put({ x: p.x, y: p.y, z: p.z, angle: p.angle, stride: p.stride, speed: p.speed, wear: p.wear, pose: p.wave > 0 ? 2 : 0, id: p.id, size: p.tall }, d)
    }
    if (mode === "walk") this.actor(s.driver).put({ ...this.walker, wear: this.dress(s.driver) })
    if (mode === "garage") {
      // Beside the car, turned to the camera.
      const x = SHOWROOM.x + 2.3, z = SHOWROOM.z - 1.9
      this.actor(s.driver).put({ x, y: groundAt(x, z, this.me.y).y, z, angle: 0.35, wear: this.dress(s.driver), pose: 0 })
    }
    if (mode === "boat") this.actor(s.driver).put({ matrix: this.boats.seat(s.vessel), wear: this.dress(s.driver), pose: 1 })
    if (s.near?.door && (mode === "car" || mode === "walk")) {
      const { x, z } = s.near.door, y = groundAt(x, z, 1).y
      this.hostWear ??= wear(HOST.skin, "#17110f", HOST.color, "#1c1e26", HOST.accent)
      this.actor(HOST).put({ x, y, z, angle: Math.atan2(x - this.eye.x, z - this.eye.z), wear: this.hostWear, pose: 2, id: 3 })
    }
    all.forEach((c) => c.end())
  }

  /**
   * Lowers the resolution when frames run late. It gives up a little sharpness to reach 60 a second, and more than
   * that only when the game would hardly be playable. A step that does not help is taken back.
   */
  pace(raw) {
    const { slow, engine } = this
    if (raw > 0.25) return // the tab was hidden
    slow.time += raw
    // Limit the wait to one second per sample, even when a busy street drops to 20 fps.
    if (++slow.frames < 90 && slow.time < 1) return
    const ms = (slow.time / slow.frames) * 1000, crawl = ms > 27, least = crawl ? 0.42 : 0.6
    slow.time = slow.frames = 0
    if (slow.before && ms > slow.before * 0.97 && !crawl) {
      this.sharpen(slow.scale)
      slow.stuck = true
    }
    slow.before = 0
    // Recover in small steps after sustained headroom. Back off if a step costs too much.
    if (ms < 17.6) {
      slow.bad = 0
      slow.good = (slow.good || 0) + 1
      if (slow.good >= (slow.backoff || 8) && this.scale < engine.tier.ceiling) {
        slow.good = 0
        slow.trial = this.scale
        this.sharpen(Math.min(engine.tier.ceiling, this.scale + 0.04))
      }
      if (slow.good >= 2 && slow.trial) {
        slow.trial = 0
        slow.backoff = 8
      }
      return
    }
    slow.good = 0
    if (slow.trial) {
      this.sharpen(slow.trial)
      slow.trial = 0
      slow.backoff = 45
      return
    }
    if (slow.stuck && !crawl) { slow.bad = 0; return }
    if (++slow.bad < 2) return
    slow.bad = 0
    if (this.scale > least + 0.02) {
      Object.assign(slow, { before: ms, scale: this.scale })
      this.sharpen(Math.max(least, this.scale * (crawl ? 0.82 : 0.9)))
    } else if (crawl && engine.pipeline.options.ao) engine.pipeline.options.ao = engine.pipeline.options.rays = false
  }

  sharpen(scale) {
    this.scale = scale
    this.engine.setSize(this.width, this.height, scale)
  }

  dispose() {
    this.ready = false
    this.gone = true
    for (const r of [this.ride, ...this.rides]) r?.dispose()
    this.probe?.dispose()
    this.mirror?.dispose()
    this.city?.maps?.forEach((t) => t?.dispose?.())
    this.engine.dispose()
  }
}
/** Thrown when the page goes away while the world is still being built. */
export class Stopped extends Error {}
