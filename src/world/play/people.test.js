import { expect, it } from "vitest"
import People from "./people"

it("only the nearest calm pedestrian waves, and only for a slow car at street level", () => {
  const people = new People(4)
  people.near = people.list
  people.list.forEach((p, i) => Object.assign(p, { x: [1, 8, 4, 18][i], z: 0, pause: 0, fear: i ? 0 : 1 }))
  const car = { x: 0, y: 0, z: 0, speed: 0 }
  people.greet({ ...car, speed: -9 })
  people.greet({ ...car, y: 8 })
  expect(people.list.some((p) => p.wave)).toBe(false)
  people.greet(car)
  expect(people.list.filter((p) => p.wave).map((p) => p.id)).toEqual([2])
  expect(people.list[2].face).toBeCloseTo(Math.PI / 2)
})
