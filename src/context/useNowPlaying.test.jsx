// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import { useNowPlaying } from "./useNowPlaying"

function Card({ id, active = true }) {
  const { track, configured } = useNowPlaying({ active })
  return <div data-testid={id}>{track?.title || (configured ? "empty" : "fallback")}</div>
}
const answer = (title) => ({ ok: true, json: async () => ({ configured: true, track: title ? { title, artist: "artist" } : null }) })
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
let epoch = Date.parse("2026-12-09T12:00:00Z")
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(epoch += 300_000)
  vi.spyOn(document, "hidden", "get").mockReturnValue(false)
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe("shared now-playing polling", () => {
  it("shares one request and schedule, keeps polling until the last unmount", async () => {
    const fetch = vi.fn(async () => answer("shared")); vi.stubGlobal("fetch", fetch)
    const a = render(<Card id="a" />); const b = render(<Card id="b" />)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId("a").textContent).toBe("shared")
    expect(screen.getByTestId("b").textContent).toBe("shared")
    a.unmount(); await flush(); expect(fetch).toHaveBeenCalledTimes(2)
    b.unmount(); await flush(); expect(fetch).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it("shares an in-flight request and aborts it only on the last unmount", async () => {
    let signal, resolve
    const fetch = vi.fn((_url, opts) => { signal = opts.signal; return new Promise(r => { resolve = r }) })
    vi.stubGlobal("fetch", fetch)
    const a = render(<Card id="a" />)
    await flush()
    const b = render(<Card id="b" />)
    await flush(); expect(fetch).toHaveBeenCalledTimes(1)
    a.unmount(); expect(signal.aborted).toBe(false)
    b.unmount(); expect(signal.aborted).toBe(true)
    await act(async () => { resolve(answer("discarded")); await Promise.resolve() })
    expect(vi.getTimerCount()).toBe(0)
  })

  it("retains the last track on failure and pauses hidden or inactive cards", async () => {
    const fetch = vi.fn(async () => answer("retained")); vi.stubGlobal("fetch", fetch)
    const card = render(<Card id="card" />); await flush()
    fetch.mockRejectedValue(new Error("offline")); await flush()
    expect(screen.getByTestId("card").textContent).toBe("retained")
    const before = fetch.mock.calls.length
    vi.spyOn(document, "hidden", "get").mockReturnValue(true)
    act(() => document.dispatchEvent(new Event("visibilitychange")))
    await flush(); expect(fetch).toHaveBeenCalledTimes(before)
    vi.spyOn(document, "hidden", "get").mockReturnValue(false)
    act(() => document.dispatchEvent(new Event("visibilitychange")))
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(fetch).toHaveBeenCalledTimes(before + 1)
    card.rerender(<Card id="card" active={false} />)
    await flush(); expect(fetch).toHaveBeenCalledTimes(before + 1)
  })
})
