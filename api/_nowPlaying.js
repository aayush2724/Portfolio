/**
 * Last.fm "now playing" proxy logic for the Vercel function in now-playing.js.
 *
 * The Last.fm key lives only in server environment variables
 * (LASTFM_API_KEY, LASTFM_USER). It is never sent to the browser, never put in
 * a response body, and never logged. Files starting with "_" are not deployed
 * as routes by Vercel.
 */
import { buildRecentTracksUrl, parseRecentTracks } from "../src/data/nowPlaying.js"

export const CACHE_TTL_MS = 25_000
export const UPSTREAM_TIMEOUT_MS = 5_000
export const MAX_UPSTREAM_BYTES = 256 * 1024

const CACHE_CONTROL = "public, s-maxage=25, stale-while-revalidate=30"

class UpstreamSizeError extends Error {}

function reportFailure(category, httpStatus, errorCode = null) {
  // Only fixed categories and validated numbers may enter logs; never upstream text.
  try {
    console.warn(JSON.stringify({
      event: "lastfm_lookup_failed",
      category,
      http_status: Number.isInteger(httpStatus) && httpStatus >= 100 && httpStatus <= 599 ? httpStatus : null,
      lastfm_error_code: Number.isSafeInteger(errorCode) && errorCode > 0 ? errorCode : null,
    }))
  } catch { /* Diagnostics must not affect the public response or fallback. */ }
}

function httpsUrl(value, hostPattern) {
  if (typeof value !== "string") return null
  try {
    const u = new URL(value)
    return u.protocol === "https:" && hostPattern.test(u.hostname) ? u.toString() : null
  } catch {
    return null
  }
}

/** Limit bytes while streaming, before decoding or parsing untrusted JSON. */
export async function readBoundedBody(response) {
  const reader = response.body?.getReader()
  if (!reader) throw new Error("Missing upstream body")
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_UPSTREAM_BYTES) throw new UpstreamSizeError("Upstream body too large")
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } finally {
    try { await reader.cancel() } finally { reader.releaseLock() }
  }
}

/** Only https Last.fm links and CDN art leave the server. */
export function sanitizeTrack(track) {
  if (!track) return null
  return {
    ...track,
    art: httpsUrl(track.art, /(^|\.)(lastfm\.freetls\.fastly\.net|last\.fm)$/i),
    url: httpsUrl(track.url, /(^|\.)last\.fm$/i),
  }
}

/**
 * @param {{ env?: Record<string,string|undefined>, fetchImpl?: typeof fetch, now?: () => number }} deps
 * Returns a Node-style (req, res) handler with its own small cache.
 */
export function createHandler({ env = process.env, fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  const cache = { body: null, at: 0 }

  async function lookup(user, apiKey) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
    let category = "network_error"
    let httpStatus = null
    try {
      const res = await fetchImpl(buildRecentTracksUrl({ user, apiKey }), {
        signal: controller.signal,
        headers: { accept: "application/json" },
        redirect: "error",
      })
      httpStatus = res.status
      category = res.ok ? "invalid_response_body" : "http_error"
      const text = await readBoundedBody(res)
      category = res.ok ? "invalid_json" : "http_error"
      const json = JSON.parse(text)
      if (!res.ok || json?.error) {
        reportFailure(res.ok ? "lastfm_error" : "http_error", httpStatus, json?.error)
        return undefined
      }
      if (!json?.recenttracks || typeof json.recenttracks !== "object") {
        reportFailure("invalid_response_shape", httpStatus)
        return undefined
      }
      category = "parser_rejection"
      const track = parseRecentTracks(json)
      const raw = json.recenttracks.track
      if (!track && !(Array.isArray(raw) && raw.length === 0)) reportFailure(category, httpStatus)
      return sanitizeTrack(track)
    } catch (error) {
      reportFailure(controller.signal.aborted ? "timeout" : error instanceof UpstreamSizeError ? "response_too_large" : category, httpStatus)
      return undefined // network error, timeout, bad JSON: caller keeps the last good answer
    } finally {
      clearTimeout(timer)
    }
  }

  return async function handler(req, res) {
    const send = (status, body, extra = {}) => {
      res.statusCode = status
      res.setHeader("Content-Type", "application/json; charset=utf-8")
      res.setHeader("X-Content-Type-Options", "nosniff")
      for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
      res.end(JSON.stringify(body))
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      return send(405, { error: "method_not_allowed" }, { Allow: "GET, HEAD", "Cache-Control": "no-store" })
    }
    const user = (env.LASTFM_USER || "").trim()
    const apiKey = (env.LASTFM_API_KEY || "").trim()
    if (!user || !apiKey) {
      return send(200, { configured: false, track: null }, { "Cache-Control": "no-store" })
    }

    if (cache.body && now() - cache.at < CACHE_TTL_MS) {
      return send(200, cache.body, { "Cache-Control": CACHE_CONTROL })
    }
    const track = await lookup(user, apiKey)
    if (track === undefined) {
      // Upstream failed: serve the last good answer if there is one, otherwise degrade quietly.
      if (cache.body) return send(200, cache.body, { "Cache-Control": "no-store" })
      return send(200, { configured: true, track: null }, { "Cache-Control": "no-store" })
    }
    cache.body = { configured: true, track }
    cache.at = now()
    return send(200, cache.body, { "Cache-Control": CACHE_CONTROL })
  }
}
