import { useEffect, useState } from "react"
import { fetchNowPlaying } from "../data/nowPlayingClient"

const POLL_MS = 30_000
const listeners = new Set()
let state = { track: null, configured: false }
let timer
let flight
let lastAttempt = 0

function publish(next) {
  if (!next) return
  if (next.track || !state.track) state = next
  for (const listener of listeners) listener(state)
}

function schedule() {
  clearTimeout(timer)
  if (!listeners.size || document.hidden || flight) return
  timer = setTimeout(tick, Math.max(0, POLL_MS - (Date.now() - lastAttempt)))
}

async function tick() {
  if (!listeners.size || document.hidden || flight) return
  lastAttempt = Date.now()
  const controller = new AbortController()
  flight = controller
  const next = await fetchNowPlaying(fetch, { signal: controller.signal })
  // A completed request from a previous subscription must not update a new one.
  if (flight !== controller) return
  flight = null
  if (listeners.size) publish(next)
  schedule()
}

function visibilityChanged() {
  schedule()
}

/** One polling loop and request shared by all active, visible listening cards. */
export function useNowPlaying({ active = true } = {}) {
  const [value, setValue] = useState(state)
  useEffect(() => {
    if (!active) return
    listeners.add(setValue)
    setValue(state)
    if (listeners.size === 1) document.addEventListener("visibilitychange", visibilityChanged)
    schedule()
    return () => {
      listeners.delete(setValue)
      if (listeners.size) return
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", visibilityChanged)
      flight?.abort()
      flight = null
    }
  }, [active])
  return value
}
