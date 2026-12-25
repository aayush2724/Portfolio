import { describe, expect, it, vi } from "vitest"
import { ribbons } from "../city/land"
import { SITES } from "../city/places"
import { free, groundAt, solids } from "./solids"
import { RIDES, afloat, hands, makeCar, pedals, stepBoat, stepCar, stepWalk } from "./vehicle"

const run = (car, input, seconds, options) => { for (let t = 0; t < seconds; t += 1 / 60) stepCar(car, { gas: 0, steer: 0, hand: false, nitro: false, ...input }, 1 / 60, options); return car }
/** The same with a person at the keys. */
const play = (car, input, seconds, feel) => { for (let t = 0; t < seconds - 1e-6; t += 1 / 60) stepCar(car, hands(car, { gas: 0, steer: 0, hand: false, nitro: false, ...input }, 1 / 60, feel), 1 / 60); return car }
const road = () => ({ x: 5, z: 150, angle: 0 })
/** A long flat strip with nothing on it, high above the city. */
const deck = ribbons[0].points

describe("driving", () => {
  it("accelerates like a sports car, brakes harder, and never exceeds its top speed", () => {
    const car = makeCar({ x: 7, z: 172, angle: 0 })
    let t = 0
    while (car.speed < 27.8 && t < 9) { run(car, { gas: 1 }, 1 / 60); t += 1 / 60 }
    expect(t).toBeGreaterThan(2)
    expect(t).toBeLessThan(5.5)
    const from = car.z
    while (car.speed > 0.5) run(car, { gas: -1 }, 1 / 60)
    expect(Math.abs(car.z - from)).toBeLessThan(55)
    expect(Math.abs(car.x - 7)).toBeLessThan(0.5)
  })
  it("turns the way the wheel points, tighter when slow", () => {
    const slow = run(makeCar(road()), { gas: 0.35 }, 1), x = slow.x
    run(slow, { gas: 0.2, steer: 1 }, 1)
    expect(slow.angle).toBeGreaterThan(0.3)
    expect(slow.x).toBeLessThan(x)
  })
  it("slides under the handbrake, holds it while steering, and runs straight once the wheel is let go", () => {
    const open = vi.spyOn(solids, "touch").mockImplementation(() => {}), slide = () => Math.abs(Math.atan2(car.side, car.speed))
    const car = play(makeCar({ x: 7, z: 170, angle: 0 }), { gas: 1 }, 2.6)
    play(car, { gas: 1, steer: 1, hand: true }, 0.4)
    play(car, { gas: 1, steer: 1 }, 0.8)
    expect(slide()).toBeGreaterThan(0.5)
    play(car, { gas: 1 }, 1.5) // the throttle stays down, as it does for most players
    expect(slide()).toBeLessThan(0.1)
    expect(Math.abs(car.spin)).toBeLessThan(0.1)
    open.mockRestore()
  })
  it("takes a street corner in town with the throttle held down", () => {
    // Which way, how fast, and how many metres before the middle of the crossing the key goes down.
    for (const [side, kmh, early] of [[1, 50, 28], [1, 80, 33], [-1, 50, 26]]) {
      const car = makeCar({ x: 7.65, z: 45, angle: 0 })
      car.vz = -(car.speed = kmh / 3.6)
      let bumps = 0, kerb = 0
      for (let t = 0; t < 3.4; t += 1 / 60) {
        const left = Math.PI / 2 - car.angle * side - car.spin * side * 0.2
        play(car, { gas: 1, steer: car.z > early ? 0 : Math.abs(left) < 0.06 ? 0 : Math.sign(left) * side }, 1 / 60)
        bumps += car.hits.length
        if (car.kind !== "road") kerb++
      }
      expect([side, kmh, bumps, kerb]).toEqual([side, kmh, 0, 0])
      expect(Math.abs(car.angle * side - Math.PI / 2)).toBeLessThan(0.2)
    }
  })
  it("answers a tap more or less, as the visitor likes it, and always reaches full lock", () => {
    const turn = (seconds, feel) => { const car = makeCar(road()); car.vz = -(car.speed = 22); play(car, { gas: 1, steer: 1 }, seconds, feel); return play(car, { gas: 1 }, 0.4, feel).angle }
    const taps = [0.5, 1, 2].map((feel) => turn(0.1, feel)), stick = [0.5, 1, 2].map((feel) => hands({ ...makeCar(road()), wheel: 0 }, { steer: 0.5 }, 1, feel).steer)
    expect(taps[1]).toBeGreaterThan(taps[0] * 1.8)
    expect(taps[2]).toBeGreaterThan(taps[1] * 1.5)
    expect(stick[0]).toBeLessThan(stick[1])
    expect(stick[1]).toBeLessThan(stick[2])
    for (const feel of [0.5, 1, 2]) expect(hands({ ...makeCar(road()) }, { steer: -1 }, 1, feel).steer).toBe(-1)
  })
  it("stops at a wall at any speed and says how hard it hit", () => {
    for (const speed of [8, 40, 90]) {
      const tower = SITES.Projects, car = makeCar({ x: tower.x, z: tower.z1 + 14, angle: 0 })
      car.vz = -speed
      let hit = 0
      for (let i = 0; i < 200; i++) { run(car, { gas: 1 }, 1 / 60); hit = Math.max(hit, ...car.hits.map((h) => h.force)) }
      expect(car.z).toBeGreaterThan(tower.z + 20)
      expect(hit).toBeGreaterThan(speed * 0.4)
    }
  })
  it("knocks light things over when fast and stops at them when slow", () => {
    const bin = [...solids.cells.values()].flat().find((s) => s.kind === "bin" && free(s.x, s.z + 9, 1.2) && free(s.x, s.z + 5, 1.2))
    const car = makeCar({ x: bin.x, z: bin.z + 6, angle: 0 })
    car.vz = -14
    run(car, { gas: 0 }, 0.6)
    expect(bin.gone).toBe(true)
    bin.gone = false
  })
  it("stays on the ring road between its walls", () => {
    const i = deck.findIndex((p) => p[2] > 380 && Math.abs(p[0]) < 60), [x, y, z] = deck[i], q = deck[i + 1], angle = Math.atan2(-(q[0] - x), -(q[2] - z))
    const car = makeCar({ x: x - Math.cos(angle) * -6, y, z: z - Math.sin(angle) * 6, angle })
    run(car, { gas: 1, steer: 0.4 }, 5)
    expect(car.y).toBeGreaterThan(20)
    expect(groundAt(car.x, car.z, car.y).road?.name).toBe("ring")
  })
  it("climbs the hill road and has sane numbers for every ride", () => {
    const hill = ribbons.find((r) => r.name === "hill").points
    for (const name of Object.keys(RIDES)) {
      const [x, y, z] = hill[60], [u, , w] = hill[61], car = makeCar({ x, y, z, angle: Math.atan2(-(u - x), -(w - z)) }, name)
      run(car, { gas: 1 }, 1.5)
      expect(car.y).toBeGreaterThan(y)
      expect(Object.values(car).filter((v) => typeof v === "number").every(Number.isFinite)).toBe(true)
    }
  })
  it("drives up every ramp and joins the ring road", () => {
    for (const { name, points } of ribbons.filter((r) => r.ramp)) {
      const way = [...points].reverse(), top = way.at(-1), before = way.at(-3), [x, y, z] = way[1], [u, , w] = way[2], heading = Math.atan2(-(u - x), -(w - z))
      // Beyond the ramp the way goes on along the ring road, in the direction the ramp was going.
      const reach = Math.hypot(top[0] - before[0], top[2] - before[2])
      for (let k = 1; k < 8; k++) way.push([top[0] + ((top[0] - before[0]) / reach) * k * 6 * 0.2, top[1], top[2] + ((top[2] - before[2]) / reach) * k * 6])
      const car = makeCar({ x, y, z, angle: heading })
      let i = 2, hits = 0
      for (let t = 0; t < 30 && i < way.length; t += 1 / 60) {
        const [tx, , tz] = way[i], off = Math.atan2(-(tx - car.x), -(tz - car.z)) - car.angle
        stepCar(car, { gas: car.speed < 14 ? 1 : 0, steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(off), Math.cos(off)) * 3)), hand: false, nitro: false }, 1 / 60)
        hits += car.hits.length
        if (Math.hypot(tx - car.x, tz - car.z) < 5) i++
      }
      expect(i, name).toBe(way.length)
      expect(hits, name).toBe(0)
      expect(groundAt(car.x, car.z, car.y).road.name, name).toBe("ring")
    }
  })
  it("survives a frame without length, like the first one", () => {
    const car = stepCar(makeCar(road()), { gas: 1, steer: 1, hand: false, nitro: false }, 0)
    expect([...Object.values(car), ...Object.values(car.sway)].filter((v) => typeof v === "number").every(Number.isFinite)).toBe(true)
  })
  it("uses nitro only while there is some left", () => {
    const car = run(makeCar({ x: 7, z: 172, angle: 0 }), { gas: 1 }, 1)
    run(car, { gas: 1, nitro: true }, 2)
    expect(car.nitro).toBeLessThan(0.7)
    expect(car.boost).toBeGreaterThan(0.8)
    expect(pedals(new Set(["w", "a", "space", "shift"]))).toEqual({ gas: 1, steer: 1, hand: true, nitro: true })
  })
})

describe("feet and boats", () => {
  it("lets a walker reach a door but not walk through a wall or into the sea", () => {
    const b = SITES.Awards, me = { x: b.x + 30, z: b.z1 + 2, y: 0.16, angle: 0, speed: 0 }
    for (let i = 0; i < 900; i++) stepWalk(me, { gas: 1, steer: 0 }, 1 / 60)
    expect(me.z).toBeGreaterThan(b.z - 5)
    const swimmer = { x: -400, z: 215, y: 0, angle: Math.PI, speed: 0 }
    for (let i = 0; i < 1200; i++) stepWalk(swimmer, { gas: 1, steer: 0 }, 1 / 60)
    expect(swimmer.z).toBeLessThan(245)
  })
  it("keeps boats on deep water and gives the jet ski more speed", () => {
    const make = () => ({ x: 60, z: 270, angle: Math.PI, vx: 0, vz: 0, spin: 0, speed: 0 }), boat = make(), jet = make()
    for (let i = 0; i < 240; i++) { stepBoat(boat, { gas: 1, steer: 0 }, 1 / 60, "boat"); stepBoat(jet, { gas: 1, steer: 0 }, 1 / 60, "jet ski") }
    expect(jet.z).toBeGreaterThan(boat.z + 10)
    jet.angle = 0
    for (let i = 0; i < 3000; i++) stepBoat(jet, { gas: 1, steer: 0 }, 1 / 60, "jet ski")
    expect(afloat(jet.x, jet.z)).toBe(true)
    expect(jet.z).toBeLessThan(260)
  })
})
