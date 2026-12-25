import { expect, it } from "vitest"
import { Marks } from "./wear"

// Facing north at the origin: ahead is -z, and the car's left is -x.
const car = { x: 0, z: 0, angle: 0 }
const wall = { x: 0, z: -2.2, nx: 0, nz: 1, force: 12 }

it("dents the nose inwards after driving into a wall, whichever way the car points", () => {
  for (const [angle, hit] of [[0, wall], [Math.PI / 2, { x: -2.2, z: 0, nx: 1, nz: 0, force: 12 }]]) {
    const marks = new Marks()
    marks.hit({ ...car, angle }, hit)
    const [dent] = marks.list
    // Bodies are modelled facing +z, so the nose is at positive z and the push points back.
    expect(dent.at.z).toBeCloseTo(2.2)
    expect(dent.at.x).toBeCloseTo(0)
    expect(dent.push.z).toBeCloseTo(-1)
    expect(marks.uniforms.uDents.value).toBe(1)
  }
})
it("shrugs off a light touch, and never dents deeper than the bodywork allows", () => {
  const marks = new Marks()
  marks.hit(car, { ...wall, force: 1 })
  expect(marks.list).toHaveLength(0)
  for (let i = 0; i < 30; i++) marks.hit(car, { ...wall, force: 40 })
  expect(marks.list.length).toBeLessThan(3)
  expect(Math.max(...marks.list.map((d) => d.deep))).toBeLessThan(0.2)
})
it("keeps the eight worst dents", () => {
  const marks = new Marks()
  for (let i = 0; i < 12; i++) marks.hit(car, { x: 1, z: 2 - i * 0.5, nx: -1, nz: 0, force: 4 + i * 0.5 })
  expect(marks.list).toHaveLength(8)
  expect(marks.uniforms.uDents.value).toBe(8)
  expect(Math.min(...marks.list.map((d) => d.deep))).toBeCloseTo((6 - 1.6) * 0.013)
})
it("is as good as new after a repair", () => {
  const marks = new Marks()
  marks.hit(car, wall)
  marks.dust(0.5)
  marks.mend()
  expect([marks.list.length, marks.uniforms.uDents.value, marks.uniforms.uDust.value]).toEqual([0, 0, 0])
})
