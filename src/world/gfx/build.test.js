import { expect, it } from "vitest"
import Build, { tiles } from "./build"

it("cuts a wide shape into squares without losing or moving a triangle", () => {
  const b = new Build()
  for (let x = -300; x <= 300; x += 60) for (let z = -300; z <= 300; z += 60) b.quad([x, 0, z + 9], [x + 9, 0, z + 9], [x + 9, 0, z], [x, 0, z])
  const whole = b.geometry(), parts = tiles(whole, 200), corners = (g) => Array.from({ length: g.index.count / 3 }, (_, t) => [0, 1, 2].map((k) => g.index.getX(t * 3 + k)).join())
  expect(parts.length).toBeGreaterThan(8)
  expect(parts.flatMap(corners).sort()).toEqual(corners(whole).sort())
  for (const p of parts) {
    expect(p.attributes.position).toBe(whole.attributes.position)
    expect(p.boundingSphere.radius).toBeLessThan(160)
  }
})

it("gives every point of a disc a direction, its middle included", () => {
  const { normal } = new Build().sheet((u, v) => [Math.cos(u * 6.2832) * v, Math.sin(u * 6.2832) * v, 0], 12, 1).geometry().attributes
  for (let i = 0; i < normal.count; i++) expect(Math.abs(normal.getZ(i))).toBeCloseTo(1, 1)
})
