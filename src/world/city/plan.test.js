import { describe, expect, it } from "vitest"
import { AVENUES, STREETS, WALK, aveHalf, blocks, buildings, dice, strHalf } from "./plan"

const area = (poly) => poly.reduce((sum, [x, z], i) => { const [u, v] = poly[(i + 1) % poly.length]; return sum + (x * v - u * z) / 2 }, 0)

describe("the city plan", () => {
  it("is the same city every time", () => {
    expect([dice(4)(), dice(4)()]).toEqual([dice(4)(), dice(4)()])
    expect(buildings.length).toBeGreaterThan(200)
  })
  it("keeps every building off the roads and pavements", () => {
    for (const { solids } of buildings) for (const { poly } of solids) for (const [x, z] of poly) {
      for (const [i, a] of AVENUES.entries()) expect(Math.abs(x - a)).toBeGreaterThanOrEqual(aveHalf(i) + WALK - 1e-6)
      for (const [j, s] of STREETS.entries()) expect(Math.abs(z - s)).toBeGreaterThanOrEqual(strHalf(j) + WALK - 1e-6)
    }
  })
  it("draws every footprint in the same direction, with real size and height", () => {
    for (const { solids, height } of buildings) {
      expect(height).toBeGreaterThan(5)
      for (const s of solids) {
        expect(area(s.poly)).toBeLessThan(-20)
        expect(s.y1).toBeGreaterThan(s.y0)
      }
    }
  })
  it("never lets two buildings share ground", () => {
    const boxes = buildings.map(({ solids: [{ poly }] }) => [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))])
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a[0] < b[2] - 0.01 && b[0] < a[2] - 0.01 && a[1] < b[3] - 0.01 && b[1] < a[3] - 0.01).toBe(false)))
  })
  it("builds tallest downtown", () => {
    const tall = [...buildings].sort((a, b) => b.height - a.height).slice(0, 8)
    for (const b of tall) expect(blocks[b.block].code).toBe("c")
  })
})
