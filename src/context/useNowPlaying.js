import { useEffect, useState } from "react"
import { LAST_LISTEN_URL, parseListen, PLAYING_NOW_URL } from "../data/nowPlaying"

const POLL_MS = 30_000
let cache = { recent: null, live: null, at: 0 }

async function read(url, signal) {
  try {
    const res = await fetch(url, { signal, cache: "no-store" })
    if (res.ok) return parseListen(await res.json())
  } catch {
    // Each lookup can fail independently. Keep the last confirmed listen.
  }
  return null
}

export function useNowPlaying({ active = true } = {}) {
  const [tracks, setTracks] = useState(cache)

  useEffect(() => {
    if (!active) return
    let timer, controller

    function stop() {
      clearTimeout(timer)
      controller?.abort()
      controller = null
    }
    function schedule() {
      stop()
      if (!document.hidden) timer = setTimeout(tick, Math.max(0, POLL_MS - (Date.now() - cache.at)))
    }
    async function tick() {
      controller = new AbortController()
      const request = controller
      const { signal } = request
      const timeout = setTimeout(() => request.abort(), 8000)
      signal.addEventListener("abort", () => clearTimeout(timeout), { once: true })
      const [recent, live] = await Promise.all([
        read(LAST_LISTEN_URL, signal).then((track) => {
          if (track && !signal.aborted) {
            cache = { ...cache, recent: track }
            setTracks(cache)
          }
          return track
        }),
        read(PLAYING_NOW_URL, signal),
      ])
      clearTimeout(timeout)
      if (signal !== controller?.signal || document.hidden) return
      cache = { recent: recent || cache.recent, live, at: Date.now() }
      setTracks(cache)
      schedule()
    }
    schedule()
    document.addEventListener("visibilitychange", schedule)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", schedule)
    }
  }, [active])

  return tracks
}
