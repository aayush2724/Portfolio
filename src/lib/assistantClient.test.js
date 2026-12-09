import { describe, it, expect, vi } from "vitest"
import { parseSse, isConfigured, probeStatus, streamChat } from "./assistantClient"

describe("assistant client", () => {
  it("is offline when VITE_API_URL is unset", () => {
    expect(isConfigured()).toBe(false)
  })

  it("parses complete SSE events and keeps the partial remainder", () => {
    const chunk = 'event: meta\ndata: {"intent":"x"}\n\n: keep-alive\n\nevent: delta\ndata: {"text":"Hel'
    const { events, rest } = parseSse(chunk)
    expect(events).toEqual([{ event: "meta", data: { intent: "x" } }])
    expect(rest).toBe('event: delta\ndata: {"text":"Hel')
    const more = parseSse(rest + 'lo"}\n\nevent: done\ndata: {}\n\n')
    expect(more.events.map((e) => e.event)).toEqual(["delta", "done"])
    expect(more.events[0].data.text).toBe("Hello")
    expect(more.rest).toBe("")
  })

  it("keeps non-JSON data as a string", () => {
    const { events } = parseSse("data: plain\n\n")
    expect(events[0]).toEqual({ event: "message", data: "plain" })
  })
})

it("keeps the production client offline even when an API environment variable is set", async () => {
  vi.stubEnv("VITE_API_URL", "http://api.test")
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  try {
    expect(isConfigured()).toBe(false)
    expect(await probeStatus()).toEqual({ live: false, reason: "recovery_offline" })
    await expect(streamChat({ message: "hello" }).next()).rejects.toMatchObject({ code: "assistant_offline" })
    expect(fetch).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})
