import { describe, expect, it } from "vitest"
import { cleanName, engineRpm } from "./sfx"

describe("cleanName", () => {
  it("keeps letters, digits and simple punctuation, capped at 16", () => {
    expect(cleanName("<b>Ayu</b> 007!!")).toBe("bAyub 007")
    expect(cleanName("Ünïcødé_name-1.x")).toBe("Ünïcødé_name-1.x")
    expect(cleanName("a".repeat(30))).toHaveLength(16)
  })
})

describe("engineRpm", () => {
  it("idles at rest, climbs through seven gears and drops revs on each shift", () => {
    expect(engineRpm(0)).toEqual({ gear: 1, rpm: 0.06 })
    const before = engineRpm(0.119)
    const after = engineRpm(0.125)
    expect([before.gear, after.gear]).toEqual([1, 2])
    expect(after.rpm).toBeLessThan(before.rpm)
    expect(engineRpm(1).gear).toBe(7)
    expect(engineRpm(-0.5)).toEqual(engineRpm(0.5))
  })
})
