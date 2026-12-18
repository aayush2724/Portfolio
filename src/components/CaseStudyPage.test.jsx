import { describe, expect, it } from "vitest"
import { pastelFrom } from "./CaseStudyPage"

const px = (...rgbs) => new Uint8ClampedArray(rgbs.flatMap((c) => [...c, 255]))
const hue = (s) => {
  const [r, g, b] = s.split(" ").map(Number)
  return r > g && r > b ? "red" : g > r && g > b ? "green" : "blue"
}

describe("pastelFrom", () => {
  it("follows the colourful pixels, not the dark or grey ones", () => {
    const tint = pastelFrom(px([10, 10, 10], [10, 10, 10], [120, 120, 120], [30, 60, 220]))
    expect(hue(tint)).toBe("blue")
  })
  it("stays light enough for dark text", () => {
    for (const c of [[200, 0, 0], [0, 150, 0], [0, 0, 0]]) {
      const [r, g, b] = pastelFrom(px(c)).split(" ").map(Number)
      expect(Math.min(r, g, b)).toBeGreaterThan(180)
    }
  })
})
