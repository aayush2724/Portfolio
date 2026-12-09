import { describe, expect, it, vi } from "vitest"
import { CACHE_TTL_MS, UPSTREAM_TIMEOUT_MS, createHandler, sanitizeTrack, readBoundedBody, MAX_UPSTREAM_BYTES } from "./_nowPlaying.js"

const SECRET = "test-key-not-real-0123456789abcdef"
const ENV = { LASTFM_USER: "someone", LASTFM_API_KEY: SECRET }
const ART = "https://lastfm.freetls.fastly.net/i/u/300x300/abc123.png"

const nowPlayingJson = {
  recenttracks: {
    track: [
      {
        artist: { "#text": "Led Zeppelin" }, album: { "#text": "Led Zeppelin IV" }, name: "Stairway to Heaven",
        image: [{ size: "extralarge", "#text": ART }], "@attr": { nowplaying: "true" },
        url: "https://www.last.fm/music/Led+Zeppelin/_/Stairway+to+Heaven",
      },
    ],
  },
}
const ok = (json) => new Response(JSON.stringify(json))

function call(handler, method = "GET") {
  const res = { headers: {}, statusCode: 0, body: "", setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } }
  return handler({ method }, res).then(() => ({ ...res, json: res.body ? JSON.parse(res.body) : null }))
}

describe("now-playing handler", () => {
  it("reports unconfigured without calling Last.fm", async () => {
    const fetchImpl = vi.fn()
    const r = await call(createHandler({ env: {}, fetchImpl }))
    expect(r.json).toEqual({ configured: false, track: null })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it("returns a normalised track and never leaks the key", async () => {
    const r = await call(createHandler({ env: ENV, fetchImpl: async () => ok(nowPlayingJson) }))
    expect(r.statusCode).toBe(200)
    expect(r.json.track).toMatchObject({ title: "Stairway to Heaven", artist: "Led Zeppelin", nowPlaying: true, art: ART })
    expect(JSON.stringify([r.body, r.headers])).not.toContain(SECRET)
    expect(r.headers["Cache-Control"]).toMatch(/s-maxage=25/)
  })

  it("caches for the TTL then refetches", async () => {
    let t = 1_000
    const fetchImpl = vi.fn(async () => ok(nowPlayingJson))
    const h = createHandler({ env: ENV, fetchImpl, now: () => t })
    await call(h); await call(h)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    t += CACHE_TTL_MS + 1
    await call(h)
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it("keeps the last good track when upstream fails, without leaking details", async () => {
    let t = 0, fail = false
    const h = createHandler({
      env: ENV, now: () => t,
      fetchImpl: async () => { if (fail) throw new Error("boom https://ws.audioscrobbler.com/?api_key=" + SECRET); return ok(nowPlayingJson) },
    })
    await call(h)
    fail = true; t += CACHE_TTL_MS + 1
    const r = await call(h)
    expect(r.json.track.title).toBe("Stairway to Heaven")
    expect(r.body).not.toContain(SECRET)
    expect(r.headers["Cache-Control"]).toBe("no-store")
  })

  it("degrades to track:null on first-call failure, bad status, bad JSON and oversize bodies", async () => {
    for (const fetchImpl of [
      async () => { throw new Error("network") },
      async () => ({ ok: false, text: async () => "" }),
      async () => new Response("<html>"),
      async () => new Response("x".repeat(300 * 1024)),
    ]) {
      const r = await call(createHandler({ env: ENV, fetchImpl }))
      expect(r.statusCode).toBe(200)
      expect(r.json).toEqual({ configured: true, track: null })
    }
  })

  it("a non-OK status does not replace a cached track", async () => {
    let t = 0, bad = false
    const h = createHandler({ env: ENV, now: () => t, fetchImpl: async () => (bad ? { ok: false, text: async () => "" } : ok(nowPlayingJson)) })
    await call(h); bad = true; t += CACHE_TTL_MS + 1
    expect((await call(h)).json.track.title).toBe("Stairway to Heaven")
  })

  it("aborts a stalled upstream after the timeout", async () => {
    vi.useFakeTimers()
    try {
      const fetchImpl = (_u, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("aborted"))))
      const p = call(createHandler({ env: ENV, fetchImpl }))
      await vi.advanceTimersByTimeAsync(UPSTREAM_TIMEOUT_MS + 1)
      expect((await p).json).toEqual({ configured: true, track: null })
    } finally {
      vi.useRealTimers()
    }
  })

  it("answers an empty profile with track:null and rejects other methods", async () => {
    const r = await call(createHandler({ env: ENV, fetchImpl: async () => ok({ recenttracks: { track: [] } }) }))
    expect(r.json).toEqual({ configured: true, track: null })
    const post = await call(createHandler({ env: ENV, fetchImpl: vi.fn() }), "POST")
    expect(post.statusCode).toBe(405)
  })

  it("drops non-https or off-site art and links", () => {
    expect(sanitizeTrack({ title: "x", art: "http://evil.example/a.png", url: "javascript:alert(1)" })).toMatchObject({ art: null, url: null })
    expect(sanitizeTrack({ title: "x", art: "https://evil.example/a.png", url: "https://last.fm.evil.example/" })).toMatchObject({ art: null, url: null })
    expect(sanitizeTrack(null)).toBeNull()
  })
})

describe("bounded upstream reader", () => {
  it("accepts exactly 256 KiB and rejects the first byte over the limit", async () => {
    expect((await readBoundedBody(new Response("a".repeat(MAX_UPSTREAM_BYTES)))).length).toBe(MAX_UPSTREAM_BYTES)
    await expect(readBoundedBody(new Response("a".repeat(MAX_UPSTREAM_BYTES + 1)))).rejects.toThrow(/too large/)
  })
  it("counts UTF-8 bytes, cancels oversized streams and stops reading", async () => {
    const cancel = vi.fn()
    const response = new Response(new ReadableStream({
      start(c) { c.enqueue(new TextEncoder().encode("é".repeat(MAX_UPSTREAM_BYTES / 2 + 1))) },
      cancel,
    }))
    await expect(readBoundedBody(response)).rejects.toThrow(/too large/)
    expect(cancel).toHaveBeenCalledOnce()
  })
  it("rejects invalid UTF-8 and missing bodies", async () => {
    await expect(readBoundedBody(new Response(new Uint8Array([255])))).rejects.toThrow()
    await expect(readBoundedBody({})).rejects.toThrow(/Missing/)
  })
  it("degrades malformed track payloads without throwing", async () => {
    for (const body of [null, {}, { recenttracks: { track: { name: 9 } } }]) {
      const result = await call(createHandler({ env: ENV, fetchImpl: async () => ok(body) }))
      expect(result.json).toEqual({ configured: true, track: null })
    }
  })
})

it("preserves the last good track on Last.fm errors and malformed responses", async () => {
  let t = 0
  const fetchImpl = vi.fn(async () => ok(nowPlayingJson))
  const handler = createHandler({ env: ENV, fetchImpl, now: () => t })
  await call(handler)
  for (const body of [{ error: 6, message: "Invalid user" }, {}, null]) {
    t += CACHE_TTL_MS + 1
    fetchImpl.mockResolvedValueOnce(ok(body))
    const result = await call(handler)
    expect(result.json.track.title).toBe("Stairway to Heaven")
    expect(result.headers["Cache-Control"]).toBe("no-store")
  }
})
