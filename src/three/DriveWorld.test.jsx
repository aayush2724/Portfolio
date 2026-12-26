// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import ErrorBoundary from "../components/ErrorBoundary"
import DriveWorld from "./DriveWorld"

const built = vi.hoisted(() => ({ tiers: [], options: [] }))
vi.mock("three", async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    capabilities = { isWebGL2: true }
    extensions = { has: () => true }
    constructor(options) {
      built.options.push(options)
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
const city = (level = "high", onError) => act(async () => void render(<ErrorBoundary onError={onError} fallback="No 3D"><DriveWorld level={level} driver={{}} game={{}} /></ErrorBoundary>))
let getContext
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  built.tiers.length = 0
  built.options.length = 0
  getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ isContextLost: () => false })
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} })
  vi.stubGlobal("requestAnimationFrame", () => 0)
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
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

it("uses one WebGL 2 context for the renderer and respects the chosen graphics level", async () => {
  await city()
  expect(getContext).toHaveBeenCalledTimes(1)
  expect(getContext).toHaveBeenCalledWith("webgl2", { antialias: false, depth: false, stencil: false })
  expect(built.options[0].context).toBe(getContext.mock.results[0].value)
  expect(built.tiers).toEqual(["high"])
})

it("recovers with browser defaults on a fresh canvas and skips the benchmark", async () => {
  getContext.mockReturnValueOnce(null)
  await city("auto")
  expect(built.tiers).toEqual([])
  await act(async () => { await vi.advanceTimersByTimeAsync(1500) })
  expect(getContext.mock.calls[1]).toEqual(["webgl2"])
  expect(getContext.mock.contexts[0]).not.toBe(getContext.mock.contexts[1])
  expect(getContext).toHaveBeenCalledTimes(2)
  expect(built.tiers).toEqual(["low"])
  expect(document.querySelectorAll("canvas")).toHaveLength(1)
})

it("requests the low-power adapter first on Low", async () => {
  await city("low")
  expect(getContext).toHaveBeenCalledWith("webgl2", expect.objectContaining({ powerPreference: "low-power" }))
  expect(built.tiers).toEqual(["low"])
})

it("waits for a visible tab and replaces a context lost before Three.js starts", async () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true)
  getContext.mockReturnValueOnce({ isContextLost: () => true })
  await city()
  expect(getContext).not.toHaveBeenCalled()
  hidden.mockReturnValue(false)
  await act(async () => void document.dispatchEvent(new Event("visibilitychange")))
  expect(getContext).toHaveBeenCalledTimes(1)
  expect(built.options).toHaveLength(0)
  await act(async () => { await vi.advanceTimersByTimeAsync(1500) })
  expect(built.tiers).toEqual(["high"])
  expect(built.options[0].context).toBe(getContext.mock.results[1].value)
})

it("recovers if the browser throws on the first request and rejects the second", async () => {
  getContext.mockImplementationOnce(() => { throw new DOMException("Adapter unavailable") }).mockReturnValueOnce(null)
  await city("auto")
  await act(async () => { await vi.advanceTimersByTimeAsync(1500) })
  expect(getContext).toHaveBeenCalledTimes(3)
  expect(built.tiers).toEqual(["low"])
})

it("stops retrying when the visitor leaves", async () => {
  getContext.mockReturnValue(null)
  await city()
  cleanup()
  await vi.advanceTimersByTimeAsync(2000)
  expect(getContext).toHaveBeenCalledTimes(1)
})

it("reports the browser's reason after bounded WebGL 2 retries", async () => {
  const onError = vi.fn()
  getContext.mockImplementation(function () {
    this.dispatchEvent(Object.assign(new Event("webglcontextcreationerror"), { statusMessage: "GPU unavailable" }))
    return null
  })
  await city("high", onError)
  await act(async () => { await vi.advanceTimersByTimeAsync(3000) })
  expect(getContext).toHaveBeenCalledTimes(3)
  expect(getContext.mock.calls[2][1].powerPreference).toBe("low-power")
  expect(onError.mock.calls[0][0]).toMatchObject({ message: "webgl-disabled", cause: "GPU unavailable" })
  expect(screen.getByText("No 3D")).toBeTruthy()
  expect(built.tiers).toEqual([])
})
