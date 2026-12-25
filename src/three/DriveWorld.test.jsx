// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import ErrorBoundary from "../components/ErrorBoundary"
import DriveWorld from "./DriveWorld"

const built = vi.hoisted(() => ({ tiers: [], reject: false, options: [] }))
vi.mock("three", async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    capabilities = { isWebGL2: true }
    extensions = { has: () => true }
    constructor(options) {
      built.options.push(options)
      if (built.reject) throw new Error("Error creating WebGL context.")
    }
    getContext = () => ({ isContextLost: () => false })
    setSize() {}
    dispose() {}
    forceContextLoss() {}
  },
}))
vi.mock("../world/play/game", () => ({
  Stopped: class extends Error {},
  default: class {
    constructor(renderer, tier) {
      built.tiers.push(tier)
      this.engine = { pipeline: { options: {} } }
    }
    load = async () => {}
    setSize() {}
    dispose() {}
  },
}))

const lose = () => act(async () => void document.querySelector("canvas").dispatchEvent(new Event("webglcontextlost")))
const city = () => act(async () => void render(<ErrorBoundary fallback="No 3D"><DriveWorld level="high" driver={{}} game={{}} /></ErrorBoundary>))
beforeEach(() => {
  built.tiers.length = 0
  built.options.length = 0
  built.reject = false
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({})
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} })
  vi.stubGlobal("requestAnimationFrame", () => 0)
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it("builds the city again when the graphics chip is reset, on Low the second time, and gives up after the third", async () => {
  await city()
  await lose()
  expect(built.tiers).toEqual(["high", "high"])
  await lose()
  expect(built.tiers).toEqual(["high", "high", "low"])
  expect(document.querySelectorAll("canvas")).toHaveLength(1)
  await lose()
  expect(screen.getByText("No 3D")).toBeTruthy()
})

it("waits until someone looks at the page before it builds the city again", async () => {
  await city()
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true)
  await lose()
  expect(built.tiers).toHaveLength(1)
  hidden.mockReturnValue(false)
  await act(async () => void document.dispatchEvent(new Event("visibilitychange")))
  expect(built.tiers).toHaveLength(2)
})

it("lets Three.js create the WebGL 2 context with the standard adapter", async () => {
  await city()
  expect(built.options[0]).toMatchObject({ antialias: false, depth: false, stencil: false })
  expect(built.options[0]).not.toHaveProperty("context")
  expect(built.options[0]).not.toHaveProperty("powerPreference")
  expect(built.tiers).toEqual(["high"])
})

it("shows the fallback when standard WebGL 2 creation fails", async () => {
  built.reject = true
  await city()
  expect(screen.getByText("No 3D")).toBeTruthy()
  expect(built.tiers).toEqual([])
})
