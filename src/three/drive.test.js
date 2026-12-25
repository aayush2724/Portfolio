import { expect, it } from "vitest"
import { arrival, ashore, badges, beside, canMove, destinations, harbor, maxXP, nearby, score, services, stars, start, stops, wallet } from "./drive"
import { buildings } from "../world/city/plan"
import { LAKE } from "../world/city/places"
import { groundAt } from "../world/play/solids"
import { afloat } from "../world/play/vehicle"

const all = [...stars.keys(), ...destinations.map((s) => s.name)]

it("blocks buildings, the pond and the sea", () => {
  for (const b of buildings) expect(canMove((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 0.4)).toBe(false)
  expect(canMove(LAKE.x, LAKE.z)).toBe(false)
  expect(canMove(0, 600)).toBe(false)
})

it("lets a car drive from the start to every stop and to every star on land", () => {
  // Spreads out from the start in steps of two metres, going only where a car fits and only up slopes it can climb.
  const STEP = 2, seen = new Map(), key = (i, j, y) => `${i},${j},${Math.round(y / 4)}`, first = start(), from = [Math.round(first.x / STEP), Math.round(first.z / STEP), 0]
  const queue = [from]
  seen.set(key(...from), from)
  for (let n = 0; n < queue.length; n++) {
    const [i, j, y] = queue[n]
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * STEP, z = (j + b) * STEP, g = groundAt(x, z, y), at = [i + a, j + b, g.y], k = key(...at)
      if (seen.has(k) || Math.abs(g.y - y) > 0.9 || (g.kind === "grass" && z < -640) || !canMove(x, z, 0.95, y)) continue
      seen.set(k, at)
      queue.push(at)
    }
  }
  const reached = ({ x, y = 0, z }, near) => queue.some(([i, j, h]) => Math.abs(h - y) < 2 && Math.hypot(i * STEP - x, j * STEP - z) < near)
  for (const s of [...destinations, ...services]) expect(reached(s, 2.5), s.name).toBe(true)
  const missing = stars.filter((s) => !reached(s, 3))
  expect(missing).toEqual([stars[11]])
  expect(afloat(stars[11].x, stars[11].z)).toBe(true)
})

it("opens each stop from its parking bay and from its door, and only there", () => {
  for (const s of [...destinations, ...services]) {
    expect(canMove(s.x, s.z), s.name).toBe(true)
    expect(nearby(arrival(s))).toBe(s)
    expect(nearby(s.door)).toBe(s)
    if (s !== harbor) expect(nearby({ x: s.x + 14 * Math.cos(s.angle), z: s.z - 14 * Math.sin(s.angle) })).not.toBe(s)
  }
})

it("counts every reward once and ignores unknown ones", () => {
  expect(new Set(all).size).toBe(all.length)
  expect(score(all)).toBe(maxXP)
  expect(score(["About", "About", 0, 0, 1, "fake", 99])).toBe(70)
})

it("unlocks completion badges without spending XP on coffee", () => {
  expect(badges([]).some((badge) => badge.earned)).toBe(false)
  expect(badges([...stars.keys()])[0].earned).toBe(true)
  expect(badges(stops.map((s) => s.name))[1].earned).toBe(true)
  expect(badges(all).every((badge) => badge.earned)).toBe(true)
  expect(wallet(all, 1)).toBe(Math.floor(maxXP / 10) - 5)
  expect(wallet([], 1)).toBe(0)
  expect(score(all)).toBe(maxXP)
})

it("offers the marina along its docks, and lets you step ashore on one", () => {
  const dock = ashore()
  expect(canMove(dock.x, dock.z, 0.4)).toBe(true)
  expect(nearby(dock)).toBe(harbor)
  expect(nearby({ x: harbor.x, z: 120 })).toBeUndefined()
})

it("puts you on free ground beside your car, wherever it is parked", () => {
  for (const s of [start(), ...destinations.map(arrival)]) {
    const by = beside({ ...s, y: 0 })
    expect(canMove(by.x, by.z, 0.4)).toBe(true)
    expect(Math.hypot(by.x - s.x, by.z - s.z)).toBeGreaterThan(1.5)
  }
})

it("starts the player on open road, away from any stop", () => {
  const { x, z } = start()
  expect(canMove(x, z, 1.6)).toBe(true)
  expect(nearby({ x, z })).toBeUndefined()
  expect(groundAt(x, z).kind).toBe("road")
})
