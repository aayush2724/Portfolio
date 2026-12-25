// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import ErrorBoundary from "../components/ErrorBoundary"
import DriveWorld from "./DriveWorld"

const built = vi.hoisted(() => [])
vi.mock("three", async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    capabilities = { isWebGL2: true }
    extensions = { has: () => true }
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
      built.push(tier)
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
  built.length = 0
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
  expect(built).toEqual(["high", "high"])
  await lose()
  expect(built).toEqual(["high", "high", "low"])
  expect(document.querySelectorAll("canvas")).toHaveLength(1)
  await lose()
  expect(screen.getByText("No 3D")).toBeTruthy()
})

it("waits until someone looks at the page before it builds the city again", async () => {
  await city()
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true)
  await lose()
  expect(built).toHaveLength(1)
  hidden.mockReturnValue(false)
  await act(async () => void document.dispatchEvent(new Event("visibilitychange")))
  expect(built).toHaveLength(2)
})

it("uses the default adapter if the high-performance context fails", async () => {
  const context = HTMLCanvasElement.prototype.getContext.mockReturnValueOnce(null)
  await city()
  expect(context.mock.calls[0][1].powerPreference).toBe("high-performance")
  expect(context.mock.calls[1][1].powerPreference).toBeUndefined()
  expect(built).toEqual(["high"])
})

it("does not build a city when the browser blocks WebGL 2", async () => {
  HTMLCanvasElement.prototype.getContext.mockReturnValue(null)
  await city()
  expect(screen.getByText("No 3D")).toBeTruthy()
  expect(built).toEqual([])
})
