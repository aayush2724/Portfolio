import { describe, expect, it } from "vitest"
import { cleanName, engineLoop } from "./sfx"

describe("cleanName", () => {
  it("keeps letters, digits and simple punctuation, capped at 16", () => {
    expect(cleanName("<b>Ayu</b> 007!!")).toBe("bAyub 007")
    expect(cleanName("Ünïcødé_name-1.x")).toBe("Ünïcødé_name-1.x")
    expect(cleanName("a".repeat(30))).toHaveLength(16)
  })
})

describe("engineLoop", () => {
  const V8 = { cylinders: 8, limit: 6000, uneven: 0.3, pipe: 1 }
  it("fills the scale without clipping and closes without a click", () => {
    const loop = engineLoop(22050, V8, 0.5, 1)
    expect(Math.max(...loop.map(Math.abs))).toBeCloseTo(1, 5)
    const jump = (i) => Math.abs(loop[(i + 1) % loop.length] - loop[i])
    const usual = Math.max(...Array.from({ length: loop.length - 1 }, (_, i) => jump(i)))
    expect(jump(loop.length - 1)).toBeLessThanOrEqual(usual)
  })

  it("plays whole engine cycles, so the pitch is the one asked for", () => {
    // 3000 revs a minute is 25 engine cycles a second.
    expect((engineLoop(22050, V8, 0.5, 0).length / 22050) * 25).toBeCloseTo(20, 2)
  })
})
