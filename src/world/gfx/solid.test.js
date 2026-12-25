import { describe, expect, it } from "vitest"
import { box, curve, mesh } from "./solid"

const area = ({ pos, index }) => {
  let sum = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pos.slice(index[i + k] * 3, index[i + k] * 3 + 3))
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k])
    sum += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2
  }
  return sum
}
/** Positive when triangles face outwards. */
const volume = ({ pos, index }) => {
  let sum = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pos.slice(index[i + k] * 3, index[i + k] * 3 + 3))
    sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
  }
  return sum
}

describe("solid shapes", () => {
  it("meshes a ball that faces outwards, with exact normals", () => {
    const m = mesh((x, y, z) => Math.hypot(x, y, z) - 1, [-1.3, -1.3, -1.3, 1.3, 1.3, 1.3], 0.1)
    expect(volume(m)).toBeCloseTo((4 / 3) * Math.PI, 1)
    for (let i = 0; i < m.pos.length; i += 3) expect(m.pos[i] * m.nor[i] + m.pos[i + 1] * m.nor[i + 1] + m.pos[i + 2] * m.nor[i + 2]).toBeGreaterThan(0.99)
  })
  it("keeps the corners of a box sharp", () => {
    const m = mesh((x, y, z) => box(x, y, z, 1, 0.5, 0.75), [-1.31, -0.81, -1.07, 1.31, 0.81, 1.07], 0.13)
    expect(volume(m)).toBeCloseTo(3, 1)
    expect(Math.max(...m.pos.filter((_, i) => i % 3 === 0))).toBeCloseTo(1, 1)
    expect(area(m)).toBeCloseTo(2 * (2 + 3 + 1.5), 0)
  })
  it("copies one half onto the other without gaps or doubled faces", () => {
    const f = (x, y, z) => box(x, y, z, 1, 0.5, 0.75, 0.2), b = [-1.4, -0.9, -1.1, 1.4, 0.9, 1.1]
    const whole = mesh(f, b, 0.1), half = mesh(f, b, 0.1, { mirror: true })
    expect(volume(half)).toBeCloseTo(volume(whole), 1)
    expect(area(half)).toBeCloseTo(area(whole), 1)
  })
  it("draws curves through their knots without overshooting", () => {
    const f = curve([[0, 0], [1, 1], [2, 1], [3, 0]], 0)
    expect([f(0), f(1), f(1.5), f(3)].map((v) => +v.toFixed(3))).toEqual([0, 1, 1, 0])
  })
})
