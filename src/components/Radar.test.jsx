// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import Radar from "./Radar"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it("survives a page that scrolls before it has been measured", () => {
  let measure, frame
  vi.stubGlobal("ResizeObserver", class {
    constructor(tell) {
      measure = tell
    }
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal("requestAnimationFrame", (run) => ((frame = run), 1))
  const { container } = render(<Radar />)
  fireEvent.scroll(window)
  act(() => frame(16))
  expect(container.querySelector(".minimap")).not.toBeNull()
  act(() => measure())
  act(() => frame(32))
  expect(container.querySelector(".minimap")).not.toBeNull()
})
