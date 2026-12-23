import { describe, expect, it } from "vitest"
import { formatRelative, parseListen } from "./nowPlaying"

const live = {
  payload: {
    count: 1,
    playing_now: true,
    listens: [
      {
        playing_now: true,
        track_metadata: {
          artist_name: "Led Zeppelin",
          track_name: "Stairway to Heaven",
          release_name: "Led Zeppelin IV",
          additional_info: { origin_url: "https://music.youtube.com/watch?v=abc" },
        },
      },
    ],
  },
}

const played = {
  payload: {
    count: 1,
    listens: [
      {
        listened_at: 1771414109,
        track_metadata: {
          artist_name: "Röyksopp",
          track_name: "Some Resolve",
          mbid_mapping: { caa_id: 32916450708, caa_release_mbid: "f1418001-7f1e-46af-bfdb-95faeded8841" },
        },
      },
    ],
  },
}

describe("parseListen", () => {
  it("reads the track playing now", () => {
    expect(parseListen(live)).toEqual({
      title: "Stairway to Heaven",
      artist: "Led Zeppelin",
      album: "Led Zeppelin IV",
      art: null,
      url: "https://music.youtube.com/watch?v=abc",
      nowPlaying: true,
      playedAt: null,
    })
  })

  it("reads the last listen with its cover and time", () => {
    const t = parseListen(played)
    expect(t.nowPlaying).toBe(false)
    expect(t.playedAt).toBe(1771414109 * 1000)
    expect(t.album).toBeNull()
    expect(t.url).toBeNull()
    expect(t.art).toBe("https://coverartarchive.org/release/f1418001-7f1e-46af-bfdb-95faeded8841/32916450708-250.jpg")
  })

  it("returns null for empty, malformed or error responses", () => {
    expect(parseListen({ payload: { count: 0, listens: [], playing_now: true } })).toBeNull()
    expect(parseListen({ code: 404, error: "Cannot find user" })).toBeNull()
    expect(parseListen({ payload: { listens: [{ track_metadata: { track_name: "" } }] } })).toBeNull()
    expect(parseListen(null)).toBeNull()
  })
})

describe("formatRelative", () => {
  const now = Date.parse("2026-11-06T12:00:00Z")
  const ago = (ms) => formatRelative(now - ms, now)
  it("floors to the largest whole unit", () => {
    expect(ago(5_000)).toBe("just now")
    expect(ago(4 * 60_000)).toBe("4m ago")
    expect(ago(2 * 3_600_000 + 59 * 60_000)).toBe("2h ago")
    expect(ago(3 * 86_400_000)).toBe("3d ago")
    expect(ago(13 * 86_400_000)).toBe("1w ago")
    expect(ago(45 * 86_400_000)).toBe("1mo ago")
    expect(ago(400 * 86_400_000)).toBe("1y ago")
  })
  it("never goes negative for clock skew", () => {
    expect(formatRelative(now + 60_000, now)).toBe("just now")
  })
})
