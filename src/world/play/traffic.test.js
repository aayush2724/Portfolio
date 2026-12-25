import { describe, expect, it } from "vitest"
import { AVENUES, STREETS, aveHalf, strHalf } from "../city/plan"
import { light } from "../city/furnish"
import { free, groundAt } from "./solids"
import Traffic, { loops, parked, pointOn } from "./traffic"
import People from "./people"

const eye = { x: 5, y: 0, z: -40, angle: 0, vx: 0, vz: 0, size: [1, 2.3] }

describe("traffic", () => {
  it("keeps every lane on tarmac and clear of posts and walls", () => {
    const at = {}
    for (const path of loops)
      for (let s = 0; s < path.length; s += 6) {
        pointOn(path, s, at)
        expect(groundAt(at.x, at.z, at.y + 0.3).kind).toBe("road")
        expect(free(at.x, at.z, 0.95, at.y + 0.3), `${at.x.toFixed()},${at.z.toFixed()}`).toBe(true)
      }
  })
  it("drives, stops at red lights and never overlaps", () => {
    const t = new Traffic(60)
    let moved = 0, ran = 0
    const was = new Map()
    for (let i = 0; i < 40 * 30; i++) {
      const time = i / 30
      t.step(1 / 30, eye, time)
      for (const c of t.cars) {
        moved = Math.max(moved, c.speed)
        const a = was.get(c)
        if (a && a.path === c.path && !c.path.ring && Math.hypot(a.x - c.x, a.z - c.z) < 4)
          for (const s of c.path.stops) if (a.s + c.size[1] < s.s && c.s + c.size[1] >= s.s + 1.5 && light(s.i, s.j, s.ns, time) === "stop" && light(s.i, s.j, s.ns, time - 1.5) === "stop") ran++
        was.set(c, { path: c.path, s: c.s, x: c.x, z: c.z })
      }
      if (i > 200 && i % 30 === 0)
        for (const [k, a] of t.cars.entries()) for (const b of t.cars.slice(k + 1)) if (Math.abs(a.y - b.y) < 2 && Math.hypot(a.x - b.x, a.z - b.z) < 1.6) throw new Error(`overlap at ${a.x.toFixed()},${a.z.toFixed()}`)
    }
    expect(moved).toBeGreaterThan(9)
    expect(ran).toBe(0)
  })
  it("waits behind the player, and a car that is hit slides and stops", () => {
    const t = new Traffic(1), at = {}
    t.step(1 / 60, eye, 0)
    const [car] = t.cars, path = loops[0]
    Object.assign(car, { ...pointOn(path, 20, {}), path, s: 20, speed: 8, loose: 0, pace: 12 })
    const player = { ...eye, ...pointOn(path, 45, at), vx: 0, vz: 0 }
    for (let i = 0; i < 400; i++) t.step(1 / 60, player, 0)
    expect(car.speed).toBeLessThan(0.5)
    expect(Math.hypot(car.x - player.x, car.z - player.z)).toBeGreaterThan(4)
    car.hit(9000, 0, 0, 1)
    expect(car.loose).toBe(1)
    for (let i = 0; i < 300; i++) t.step(1 / 60, player, 0)
    expect(Math.hypot(car.vx, car.vz)).toBeLessThan(0.3)
  })
  it("parks cars at the kerb, off the lanes and away from doors", () => {
    expect(parked.length).toBeGreaterThan(200)
    for (const c of parked) {
      const j = Math.round((c.z + 540) / 90), i = Math.round((c.x + 480) / 120)
      expect(Math.abs(c.z - STREETS[j])).toBeGreaterThan(4.6)
      expect(Math.abs(c.z - STREETS[j])).toBeLessThan(strHalf(j))
      expect(Math.abs(c.x - AVENUES[i])).toBeGreaterThan(aveHalf(i) + 3)
    }
  })
})
describe("people", () => {
  it("walk on pavements and jump out of the way of a fast car", () => {
    const people = new People(40)
    for (let i = 0; i < 300; i++) people.step(1 / 30, eye, [])
    const walker = people.list.find((p) => p.x < 9e4 && p.pause <= 0)
    expect(["walk", "grass"]).toContain(groundAt(walker.x, walker.z).kind)
    const car = { x: walker.x, z: walker.z + 16, vx: 0, vz: -20 }
    let nearest = 99
    for (let i = 0; i < 60; i++) { car.z += car.vz / 60; people.step(1 / 60, eye, [car]); nearest = Math.min(nearest, Math.max(Math.abs(walker.x - car.x) - 0.95, Math.abs(walker.z - car.z) - 2.3)) }
    expect(nearest).toBeGreaterThan(0.1)
  })
})
