import { expect, it } from "vitest"
import { arrival, canMove, drive, nearby, score, stars, destinations, trees, maxXP, worldBounds, lots, skyline, blocked, umbrellas, start } from "./drive"

it("blocks skyline buildings for both movement and the chase camera", () => {
  for (const building of skyline) {
    expect(canMove(building.x, building.z)).toBe(false)
    expect(blocked(building.x, building.z, 0.45)).toBe(true)
  }
})

it("blocks benches and moving car and pedestrian bodies", () => {
  const lot = lots.find((l) => l.kind !== "Pond")
  expect(canMove(lot.x + 5, lot.z + 9.46, 0.36)).toBe(false)
  for (const body of [{ width: 1.71, depth: 0.85 }, { width: 0.35, depth: 0.35 }]) {
    const car = { x: 0, z: 10, angle: 0, speed: 18 }
    const obstacle = { x: 0, z: 5, ...body }
    for (let i = 0; i < 120; i++) drive(car, new Set(["w"]), 1 / 60, false, [obstacle])
    expect(car.z).toBeGreaterThanOrEqual(obstacle.z + obstacle.depth + 1.6)
  }
})

it("keeps the whole car inside every ground edge", () => {
  for (const [x, z, angle] of [
    [worldBounds.left + 2, 0, Math.PI / 2],
    [worldBounds.right - 2, 0, -Math.PI / 2],
    [0, worldBounds.back + 2, 0],
    [0, worldBounds.front - 2, Math.PI],
  ]) {
    const car = { x, z, angle, speed: 18 }
    for (let i = 0; i < 60; i++) drive(car, new Set(["w"]), 1 / 60)
    expect(car.x).toBeGreaterThan(worldBounds.left + 1.5)
    expect(car.x).toBeLessThan(worldBounds.right - 1.5)
    expect(car.z).toBeGreaterThan(worldBounds.back + 1.5)
    expect(car.z).toBeLessThan(worldBounds.front - 1.5)
  }
})

it("stops at a building and prevents walking into ponds, trees and the sea", () => {
  const c = { x: 16, z: 3, angle: 0, speed: 0 }
  for (let i = 0; i < 120; i++) drive(c, new Set(["w"]), 1 / 60)
  expect(c.z).toBeGreaterThanOrEqual(-7.4)
  expect(c.z).toBeLessThan(-7.05)
  expect(canMove(-80, -80)).toBe(false)
  expect(canMove(trees[0].x, trees[0].z)).toBe(false)
  expect(canMove(0, 151)).toBe(false)
  expect(canMove(132, 0)).toBe(true)
  const car = { x: 17.7, z: 3, angle: 0, speed: 0 }
  for (let i = 0; i < 180; i++) drive(car, new Set(["w"]), 1 / 60)
  expect(car.z).toBeLessThan(-7.05)
})
it("all stars and entrances are reachable and rewards are unique", () => {
  for (const [x, z] of stars) expect(canMove(x, z)).toBe(true)
  for (const s of destinations) {
    const c = arrival(s)
    expect(canMove(c.x, c.z)).toBe(true)
    expect(nearby(c)).toBe(s)
    expect(nearby({ x: s.x, z: s.z - 7 })).toBeUndefined()
  }
  expect(score([...stars.keys(), ...destinations.map((s) => s.name)])).toBe(maxXP)
  expect(score(["About", "About", 0, 0, 1, "fake", 99])).toBe(70)
})

it("unlocks completion badges without spending XP on coffee", async () => {
  const { badges, wallet, services } = await import("./drive")
  const all = [...stars.keys(), ...destinations.map((s) => s.name)]
  expect(badges([]).some((badge) => badge.earned)).toBe(false)
  expect(badges([...stars.keys()])[0].earned).toBe(true)
  expect(badges(all).every((badge) => badge.earned)).toBe(true)
  expect(wallet(all, 1)).toBe(Math.floor(maxXP / 10) - 5)
  expect(wallet([], 1)).toBe(0)
  expect(score(all)).toBe(maxXP)
  for (const service of services) {
    expect(canMove(arrival(service).x, arrival(service).z)).toBe(true)
    expect(nearby(arrival(service))).toBe(service)
  }
})
it("keeps both sea vehicles offshore and gives the jet ski more speed", async () => {
  const { sail } = await import("./drive")
  const boat = { x: 0, z: 160, angle: Math.PI, speed: 0 }
  const jet = { ...boat }
  for (let i = 0; i < 60; i++) {
    sail(boat, new Set(["w"]), 1 / 60, "boat")
    sail(jet, new Set(["w"]), 1 / 60, "jet ski")
  }
  expect(jet.z).toBeGreaterThan(boat.z)
  for (let i = 0; i < 3000; i++) sail(jet, new Set(["s"]), 1 / 60, "jet ski")
  expect(jet.z).toBe(155)
})

it("offers marina boarding from the reachable beach instead of requiring entry into the sea", async () => {
  const { harbor } = await import("./drive")
  for (const x of [harbor.x - 8, harbor.x, harbor.x + 8]) {
    expect(canMove(x, 145, 1.6)).toBe(true)
    expect(nearby({ x, z: 145 })).toBe(harbor)
  }
  expect(nearby({ x: harbor.x, z: 128 })).toBe(harbor)
  const returned = arrival(harbor)
  for (let i = 0; i < 120; i++) drive(returned, new Set(["w"]), 1 / 60)
  expect(returned.z).toBeLessThan(120)
})

it("does not let a stale sea frame pull a dismounted walker back into the water", async () => {
  const { sail, harbor } = await import("./drive")
  const walker = arrival(harbor)
  const dock = { ...walker }
  sail(walker, new Set(["w"]), 1 / 60, "jet ski")
  expect(walker).toEqual(dock)
  for (let i = 0; i < 120; i++) drive(walker, new Set(["w"]), 1 / 60, true)
  expect(walker.z).toBeLessThan(dock.z - 5)
})

it("keeps umbrellas on the sand and solid", () => {
  for (const u of umbrellas) {
    expect(u.z).toBeGreaterThan(worldBounds.shore + 2)
    expect(u.z).toBeLessThan(worldBounds.front - 2)
    expect(canMove(u.x, u.z, 0.36)).toBe(false)
  }
})

it("starts the player on open road, clear of every traffic lane", () => {
  const { x, z } = start()
  expect(canMove(x, z, 1.6)).toBe(true)
  expect(nearby({ x, z })).toBeUndefined()
  // Lanes run along x, 2 units either side of every 32-unit street.
  const toStreet = Math.abs(z - 32 * Math.round(z / 32))
  expect(toStreet).toBeGreaterThan(2 + 0.85 + 1.6)
})
