import { describe, expect, it } from "vitest"
import { EDGE } from "./plan"
import { LOOKOUT, SEA, SHORE, SIGN_SPOT, eachRoad, land, ribbons } from "./land"

describe("the land around the city", () => {
  it("is flat under the streets, sinks below the sea at the shore and rises to the north", () => {
    for (const [x, z] of [[0, 0], [-480, -540], [480, 180], [EDGE.left - 20, 0]]) expect(Math.abs(land(x, z))).toBeLessThan(0.2)
    expect(land(0, SHORE - 12)).toBeGreaterThan(SEA)
    expect(land(0, SHORE + 12)).toBeLessThan(SEA)
    expect(land(0, -1000)).toBeGreaterThan(40)
    expect(SIGN_SPOT.y).toBeGreaterThan(45)
  })
  it("gives every road a slope a car can climb and no broken joints", () => {
    for (const { name, points } of ribbons)
      points.slice(1).forEach((b, i) => {
        const a = points[i], run = Math.hypot(b[0] - a[0], b[2] - a[2])
        expect(run, name).toBeGreaterThan(2)
        expect(run, name).toBeLessThan(12)
        expect(Math.abs(b[1] - a[1]) / run, `${name} ${i}`).toBeLessThan(0.2)
      })
  })
  it("lays the hill road on the ground instead of above or below it", () => {
    const hill = ribbons.find((r) => r.name === "hill")
    for (const [x, y, z] of hill.points.slice(8)) expect(Math.abs(land(x, z) - y)).toBeLessThan(0.4)
    const [x, , z] = hill.points.at(-1)
    expect(Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z)).toBeLessThan(LOOKOUT.r)
  })
  it("joins every ramp to the ring road at the top and the streets at the bottom", () => {
    for (const { ramp, points } of ribbons) {
      if (!ramp) continue
      let near = 99
      eachRoad(points[0][0], points[0][2], (r, _i, _t, across, y) => { if (r.name === "ring") near = Math.min(near, Math.abs(y - points[0][1]) + Math.max(0, Math.abs(across) - 13)) })
      expect(near).toBeLessThan(0.3)
      expect(points.at(-1)[1]).toBeLessThan(0.1)
      expect(Math.abs(points.at(-1)[0])).toBeLessThan(-EDGE.left)
    }
  })
  it("keeps the bridge high enough for boats", () => {
    const over = ribbons[0].points.filter(([x, , z]) => z > 370 && Math.abs(x) < 300)
    expect(over.length).toBeGreaterThan(20)
    for (const [, y] of over) expect(y - SEA).toBeGreaterThan(24)
  })
})
