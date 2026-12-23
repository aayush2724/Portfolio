/**
 * Live "Currently vibing to" data, read from ListenBrainz.
 *
 * YouTube Music has no listening API, so plays reach the site through a
 * scrobbler (Web Scrobbler in the browser, Pano Scrobbler on Android) that
 * submits each one to ListenBrainz. Reading a public profile needs no key.
 * (Last.fm did this job until its read API became Pro-only in December 2026.)
 *
 * Pure functions only; the polling hook lives in context/useNowPlaying.js so
 * these can be unit-tested against recorded API responses.
 */

const USER = "aayush2724"
const API = `https://api.listenbrainz.org/1/user/${USER}`

export const PLAYING_NOW_URL = `${API}/playing-now`
export const LAST_LISTEN_URL = `${API}/listens?count=1`

/** First listen of either response → one normalised track, or null when there is none. */
export function parseListen(json) {
  const listen = json?.payload?.listens?.[0]
  const meta = listen?.track_metadata
  if (!meta || typeof meta.track_name !== "string" || !meta.track_name) return null

  const nowPlaying = json.payload.playing_now === true
  const { caa_id: coverId, caa_release_mbid: release } = meta.mbid_mapping || {}
  const url = meta.additional_info?.origin_url
  const at = Number(listen.listened_at)
  return {
    title: meta.track_name,
    artist: typeof meta.artist_name === "string" ? meta.artist_name : "",
    album: meta.release_name || null,
    art: coverId && release ? `https://coverartarchive.org/release/${release}/${coverId}-250.jpg` : null,
    url: typeof url === "string" ? url : null,
    nowPlaying,
    playedAt: !nowPlaying && at > 0 ? at * 1000 : null,
  }
}

/** "just now" / "4m ago" / "2h ago" / "3d ago" — floored, like a chat timestamp. */
export function formatRelative(thenMs, nowMs = Date.now()) {
  const s = Math.max(0, Math.floor((nowMs - thenMs) / 1000))
  if (s < 60) return "just now"
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  const w = Math.floor(d / 7)
  if (w < 5) return `${w}w ago`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `${mo}mo ago`
  return `${Math.floor(d / 365)}y ago`
}
