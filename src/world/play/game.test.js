import { expect, it } from "vitest"
import { TIERS } from "../engine"
import Game from "./game"

/** Runs only the speed rule: `cost(scale)` is how many milliseconds a frame takes at that resolution. */
const settle = (cost, seconds = 60, tier = TIERS.high) => {
  const game = { scale: tier.scale, slow: { time: 0, frames: 0, bad: 0, before: 0 }, engine: { tier, pipeline: { options: { ao: true, rays: true } } }, sharpen(s) { this.scale = s } }
  for (let t = 0; t < seconds; ) { const dt = cost(game.scale, game) / 1000; Game.prototype.pace.call(game, dt); t += dt }
  return game
}

it("keeps full sharpness while frames are on time", () => {
  expect(settle(() => 16.7).scale).toBe(1)
})
it("gives up only as much sharpness as 60 frames a second needs", () => {
  const { scale } = settle((s) => Math.max(16.7, 25 * s * s))
  expect(scale).toBeGreaterThan(0.75)
  expect(scale).toBeLessThan(0.9)
})
it("takes a step back that did not help, and does not try it again", () => {
  expect(settle(() => 21).scale).toBe(1)
})
it("goes further when the game hardly runs, and drops the soft shadows last", () => {
  const game = settle(() => 60, 120)
  expect(game.scale).toBeCloseTo(0.42, 1)
  expect(game.engine.pipeline.options).toEqual({ ao: false, rays: false })
})
it("ignores the pause after a hidden tab", () => {
  let n = 0
  expect(settle(() => (n++ % 50 ? 16.7 : 4000), 200).scale).toBe(1)
})

it("responds within two seconds of sustained lag but ignores a single hitch", () => {
  expect(settle(() => 50, 2.1).scale).toBeLessThan(1)
  let frame = 0
  expect(settle(() => (++frame === 35 ? 160 : 16.7), 4).scale).toBe(1)
})

it.each([TIERS.medium, TIERS.low])("increases detail only when frames stay smooth and rolls back an expensive step", (tier) => {
  expect(settle(() => 16.7, 6, tier).scale).toBe(tier.scale)
  expect(settle(() => 16.7, 70, tier).scale).toBe(tier.ceiling)
  expect(settle((scale) => scale > tier.scale ? 24 : 16.7, 12, tier).scale).toBe(tier.scale)
})
