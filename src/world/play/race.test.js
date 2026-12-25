import { describe, expect, it } from "vitest"
import Race, { COURSES, slot } from "./race"
import { solids } from "./solids"
import { makeCar } from "./vehicle"

const RIVALS = [{ name: "Zee", ride: "Violet Comet" }, { name: "Sky", ride: "Midnight RS" }, { name: "Isha", ride: "Ocean Sprint" }]

describe.each(Object.entries(COURSES))("%s", (id, course) => {
  it("keeps its line and grid clear of anything solid", () => {
    for (let run = 0; run < course.total; run += 4) {
      const p = course.at(run)
      solids.touch(p.x, p.z, 1.1, p.y, (solid) => { throw new Error(`${solid.kind || "wall"} on the line at ${Math.round(run)} m (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`) })
    }
    for (let i = 0; i < 4; i++) { const p = slot(course, i); solids.touch(p.x, p.z, 1.1, p.y, () => { throw new Error(`grid place ${i} is blocked`) }) }
  })

  it("is finished by every rival, at a believable speed", () => {
    // The player's car is parked far away, so the rivals have the road to themselves.
    const race = new Race(course, makeCar({ x: 0, y: 0, z: 5000, angle: 0 }), RIVALS)
    for (let t = 0; t < 240 && race.rivals.some((r) => !r.time); t += 1 / 30) {
      race.me.run = Math.max(...race.rivals.map((r) => r.run)) // no holding back
      race.step(1 / 30, 0.4)
    }
    const log = race.rivals.map((r) => `${r.name} ${r.time?.toFixed(1)}s resets ${r.resets || 0}`).join(", ")
    for (const r of race.rivals) {
      expect(r.time, log).toBeGreaterThan(course.total / 75)
      expect(r.time, log).toBeLessThan(course.total / 17)
      expect(r.resets || 0, log).toBeLessThan(2)
    }
  })
})

describe("the player", () => {
  const course = COURSES.city
  /** Moves the player's car along the line at a steady pace, without physics. */
  const cruise = (race, from, to, speed = 60) => {
    for (let run = from; run < to; run += speed / 30) {
      Object.assign(race.me.car, course.at(run))
      race.step(1 / 30)
    }
  }

  it("waits for the lights, passes every checkpoint and is timed", () => {
    const race = new Race(course, makeCar(slot(course, 3)), RIVALS)
    expect(race.board()).toMatchObject({ place: 4, of: 4, lap: 1, laps: 2, count: "", time: 0 })
    for (let t = 0; t < 3.95; t += 1 / 30) race.step(1 / 30)
    expect(race.sounds.filter((s) => s.kind === "beep")).toHaveLength(4)
    expect(race.racing).toBe(true)
    expect(race.board().count).toBe("Go")
    cruise(race, 0, course.path.length + 50)
    expect(race.board()).toMatchObject({ place: 1, lap: 2, done: false, wrong: false })
    cruise(race, course.path.length + 50, course.total + 4)
    expect(race.board()).toMatchObject({ place: 1, done: true, left: 0 })
    const [first, ...rest] = race.result()
    expect(first.me).toBe(true)
    expect(first.time).toBeCloseTo(course.total / 60, 0)
    for (const r of rest) expect(r.time).toBeGreaterThan(first.time)
  })

  it("gets no credit for a short cut, and comes back at the last checkpoint", () => {
    const race = new Race(course, makeCar(slot(course, 3)), RIVALS)
    race.time = 0
    cruise(race, 0, course.gates[2].run + 5)
    expect(race.me.next).toBe(3)
    Object.assign(race.me.car, course.at(course.gates[8].run))
    for (let i = 0; i < 30; i++) race.step(1 / 30)
    expect(race.me.next).toBe(3)
    expect(race.spot()).toMatchObject({ x: course.gates[2].x, z: course.gates[2].z })
  })

  it("is told when driving the wrong way", () => {
    const race = new Race(course, makeCar(slot(course, 3)), RIVALS), p = course.at(100)
    race.time = 0
    Object.assign(race.me.car, p, { angle: p.angle + Math.PI, speed: 20 })
    for (let i = 0; i < 45; i++) race.step(1 / 30)
    expect(race.board().wrong).toBe(true)
  })
})
