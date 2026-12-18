import { expect, it } from "vitest"
import { arrival, canMove, drive, nearby, score, stars, destinations, trees, maxXP } from "./drive"

it("stops at a building and prevents walking into ponds, trees and the sea", () => {
  const c = { x: 16, z: 3, angle: 0, speed: 0 }
  for (let i = 0; i < 120; i++) drive(c, new Set(["w"]), 1 / 60)
  expect(c.z).toBeGreaterThanOrEqual(-7.4)
  expect(c.z).toBeLessThan(-7.05)
  expect(canMove(-80, -80)).toBe(false)
  expect(canMove(trees[0].x, trees[0].z)).toBe(false)
  expect(canMove(0, 87)).toBe(false)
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
