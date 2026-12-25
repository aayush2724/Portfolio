// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import Shot from "./Shot"

let watchers, cores
const see = (isIntersecting) => act(() => watchers.forEach((tell) => tell([{ isIntersecting }])))
beforeEach(() => {
  // jsdom reports the host CPU count, which can put CI in low-power mode.
  cores = vi.spyOn(navigator, "hardwareConcurrency", "get").mockReturnValue(8)
  vi.useFakeTimers()
  watchers = new Set()
  window.matchMedia = vi.fn(() => ({ matches: false, addListener() {}, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell) {
      this.tell = tell
    }
    observe() {
      watchers.add(this.tell)
    }
    disconnect() {
      watchers.delete(this.tell)
    }
  })
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it("fetches a film only when it is near, and lets it rest while the page scrolls", () => {
  const { play, pause } = HTMLMediaElement.prototype
  const { container } = render(<Shot name="stats" film="wide" />)
  expect(container.querySelector("video")).not.toBeNull()
  expect(container.querySelector("source[src]")).toBeNull()

  see(true) // near
  expect(container.querySelector("video source").getAttribute("src")).toBe("/city/film/stats.webm")
  see(true) // on screen
  expect(play).toHaveBeenCalledTimes(1)

  fireEvent.scroll(window)
  expect(pause).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(100)
  fireEvent.scroll(window)
  vi.advanceTimersByTime(100)
  expect(play).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(100)
  expect(play).toHaveBeenCalledTimes(2)

  see(false) // out of sight: scrolling elsewhere does not start it again
  fireEvent.scroll(window)
  vi.advanceTimersByTime(500)
  expect(play).toHaveBeenCalledTimes(2)
})

it("keeps the still picture on a four-core device", () => {
  cores.mockReturnValue(4)
  const { container } = render(<Shot name="stats" film="wide" />)
  expect(container.querySelector("img").getAttribute("src")).toBe("/city/stats.webp")
  expect(container.querySelector("video")).toBeNull()
})

it("has no film for visitors who switched motion off", () => {
  window.matchMedia = vi.fn((query) => ({ matches: query.includes("reduced-motion"), addListener() {}, addEventListener() {}, removeEventListener() {} }))
  expect(render(<Shot name="stats" film="wide" />).container.querySelector("video")).toBeNull()
})
