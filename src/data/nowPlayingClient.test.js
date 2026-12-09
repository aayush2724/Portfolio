import { describe, expect, it } from "vitest"
import { fetchNowPlaying, normalizeResponse } from "./nowPlayingClient"

const track = { title: "Time", artist: "Pink Floyd", album: null, art: null, url: "https://www.last.fm/x", nowPlaying: false, playedAt: 1700000000000 }
const reply = (body, ok = true) => async () => ({ ok, json: async () => body })

describe("now-playing client", () => {
  it("accepts the documented shape", () => {
    expect(normalizeResponse({ configured: true, track })).toEqual({ configured: true, track })
  })
  it("treats unconfigured, empty and malformed responses as no track", () => {
    expect(normalizeResponse({ configured: false, track: null })).toEqual({ configured: false, track: null })
    expect(normalizeResponse({ configured: true, track: null })).toEqual({ configured: true, track: null })
    expect(normalizeResponse({ configured: true, track: { title: 42 } })).toEqual({ configured: true, track: null })
    expect(normalizeResponse(null)).toEqual({ configured: false, track: null })
  })
  it("a live track carries no playedAt", () => {
    expect(normalizeResponse({ configured: true, track: { ...track, nowPlaying: true } }).track.playedAt).toBeNull()
  })
  it("returns null on HTTP errors, rejections and bad JSON so the card keeps its state", async () => {
    expect(await fetchNowPlaying(reply({}, false))).toBeNull()
    expect(await fetchNowPlaying(async () => { throw new Error("offline") })).toBeNull()
    expect(await fetchNowPlaying(async () => ({ ok: true, json: async () => { throw new Error("bad") } }))).toBeNull()
  })
  it("requests only the same-origin path, without credentials", async () => {
    let seen
    await fetchNowPlaying(async (url, init) => { seen = [url, init]; return { ok: true, json: async () => ({ configured: false }) } })
    expect(seen[0]).toBe("/api/now-playing")
    expect(seen[1].credentials).toBe("omit")
  })
})
