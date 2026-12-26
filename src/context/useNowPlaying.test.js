// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { LAST_LISTEN_URL } from "../data/nowPlaying"
import { useNowPlaying } from "./useNowPlaying"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it("shows the last listen even when the live lookup fails, only fetching in view", async () => {
  const listen = { listened_at: 123, track_metadata: { track_name: "Yesterday's track" } }
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    if (url !== LAST_LISTEN_URL) throw new Error("Offline")
    return { ok: true, json: async () => ({ payload: { listens: [listen] } }) }
  }))
  const { result, rerender } = renderHook((active) => useNowPlaying({ active }), { initialProps: false })
  expect(fetch).not.toHaveBeenCalled()
  rerender(true)
  await waitFor(() => expect(result.current.recent?.title).toBe("Yesterday's track"))
  expect(result.current.live).toBeNull()
})
