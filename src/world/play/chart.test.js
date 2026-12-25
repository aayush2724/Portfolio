import { describe, expect, it } from "vitest"
import { destinations, services, start } from "../../three/drive"
import { AVENUES, STREETS, aveHalf, strHalf } from "../city/plan"
import { length, route } from "./chart"

const onStreet = (x, z) => AVENUES.some((a, i) => Math.abs(x - a) <= aveHalf(i) + 0.5) || STREETS.some((s, j) => Math.abs(z - s) <= strHalf(j) + 0.5)

describe("the way to a stop", () => {
  it("follows the streets from anywhere on them and is never absurdly long", () => {
    const from = [start(), { x: AVENUES[1] + 3, z: -300 }, { x: 200, z: STREETS[3] - 3 }, { x: AVENUES[6], z: STREETS[1] }]
    for (const a of from)
      for (const goal of [...destinations, ...services]) {
        const way = route(a, goal), last = way.at(-1)
        expect(last, goal.name).toEqual([goal.x, goal.z])
        for (let k = 1; k < way.length - 1; k++) {
          const [x, z] = way[k - 1], [u, w] = way[k]
          for (let t = 0; t <= 1; t += 0.1) expect(onStreet(x + (u - x) * t, z + (w - z) * t), `${goal.name} at ${Math.round(x + (u - x) * t)}, ${Math.round(z + (w - z) * t)}`).toBe(true)
        }
        expect(length(way)).toBeLessThan(Math.abs(goal.x - a.x) + Math.abs(goal.z - a.z) + 300)
      }
  })
  it("leads straight ahead when the stop is further along the same street", () => {
    for (const goal of destinations.filter((d) => "nsew".includes(d.side))) {
      const x = goal.x + Math.sin(goal.angle) * 24, z = goal.z + Math.cos(goal.angle) * 24
      expect(length(route({ x, z }, goal)), goal.name).toBeLessThan(24 + 20)
    }
  })
})
