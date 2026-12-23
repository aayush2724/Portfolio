import { useEffect, useState } from "react"
import { LAST_LISTEN_URL, parseListen, PLAYING_NOW_URL } from "../data/nowPlaying"

const POLL_MS = 30_000

// One answer shared by every card on the page (Now and Beyond Code), so two
// cards never double-poll and one scrolling into view starts from the last
// result instead of refetching.
const cache = { track: null, at: 0 }

/**
 * Polls ListenBrainz for the current track, or the last one played, while `active` (the card is on
 * screen) and the tab is visible. A failed request keeps the last good track
 * rather than blanking the card; a profile with no listens yields null.
 */
export function useNowPlaying({ active = true } = {}) {
  const [track, setTrack] = useState(cache.track)

  useEffect(() => {
    if (!active) return
    let cancelled = false
    let timer
    const controller = new AbortController()
    async function read(url) {
      const res = await fetch(url, { signal: controller.signal, cache: "no-store" })
      return res.ok ? parseListen(await res.json()) : null
    }
    if (cache.track) setTrack(cache.track)

    function schedule(delay = POLL_MS) {
      clearTimeout(timer)
      timer = setTimeout(tick, delay)
    }

    async function tick() {
      if (cancelled) return
      if (document.hidden) return // visibilitychange restarts the loop
      cache.at = Date.now()
      try {
        const next = (await read(PLAYING_NOW_URL)) || (await read(LAST_LISTEN_URL))
        if (next) {
          cache.track = next
          if (!cancelled) setTrack(next)
        }
      } catch {
        // network error or abort — keep whatever is already shown
      }
      if (!cancelled) schedule()
    }

    const onVisibility = () => {
      if (!document.hidden) schedule(0)
    }
    document.addEventListener("visibilitychange", onVisibility)
    schedule(Math.max(0, POLL_MS - (Date.now() - cache.at)))

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [active])

  return { track }
}
