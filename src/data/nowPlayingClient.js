/**
 * Browser side of the listening card. Asks the same-origin /api/now-playing
 * function (which holds the Last.fm key) and validates what comes back.
 * Pure and fetch-injectable so it can be tested without a browser.
 */
export const NOW_PLAYING_PATH = "/api/now-playing"

const str = (v) => (typeof v === "string" ? v : null)

/** Accepts only the documented shape; anything else is treated as "no track". */
export function normalizeResponse(json) {
  if (!json || typeof json !== "object" || json.configured !== true) return { configured: false, track: null }
  const t = json.track
  if (!t || typeof t !== "object" || typeof t.title !== "string" || !t.title) return { configured: true, track: null }
  const played = Number(t.playedAt)
  return {
    configured: true,
    track: {
      title: t.title,
      artist: str(t.artist) || "",
      album: str(t.album),
      art: str(t.art),
      url: str(t.url),
      nowPlaying: t.nowPlaying === true,
      playedAt: !t.nowPlaying && Number.isFinite(played) && played > 0 ? played : null,
    },
  }
}

/** Resolves to { configured, track } or null when the request itself failed (keep what is shown). */
export async function fetchNowPlaying(fetchImpl = globalThis.fetch, { signal } = {}) {
  try {
    const res = await fetchImpl(NOW_PLAYING_PATH, { signal, cache: "no-store", credentials: "omit" })
    if (!res.ok) return null
    return normalizeResponse(await res.json())
  } catch {
    return null
  }
}
