import { useSyncExternalStore } from "react"

const asks = (query) => queries?.[WATCHED.indexOf(query)]?.matches ??
  (typeof window !== "undefined" && Boolean(window.matchMedia?.(query)?.matches))

/** What the visitor chose for the text version: "full", "calm" or "off" (lib/look.js). Undefined anywhere else. */
const chosen = () => (typeof document === "undefined" ? undefined : document.documentElement.dataset.motion)

/** True when the device is a touch/phone-class device. */
export const coarsePointer = () => asks("(pointer: coarse)")

// Read the media query rather than innerWidth: when the viewport changes, the
// query's change event can fire before innerWidth reflects the new size, and
// a hook that re-reads innerWidth there sticks on the stale answer.
const smallScreen = () => asks("(max-width: 767px)")

/** Nothing should move: the visitor said so here, or else their device does. */
export const reducedMotion = () => (chosen() ? chosen() === "off" : asks("(prefers-reduced-motion: reduce)"))

/**
 * Weak hardware: <=4 logical cores or <=4GB RAM. Both hints are advisory and
 * missing on Safari, so they only ever add devices to the low-power set.
 */
const weakHardware = () => {
  if (typeof navigator === "undefined") return false
  const cores = navigator.hardwareConcurrency
  const mem = navigator.deviceMemory
  return (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4)
}

/** The same answer as useLowPower(), read once, for code outside React. */
export const lowPowerNow = () => chosen() === "calm" || coarsePointer() || smallScreen() || reducedMotion() || weakHardware()

const WATCHED = ["(pointer: coarse)", "(prefers-reduced-motion: reduce)", "(max-width: 767px)"]

// The whole page shares one set of media listeners, even with dozens of shots and cards.
const listeners = new Set()
let queries
function changed() {
  for (const notify of listeners) notify()
}
function subscribe(notify) {
  if (!listeners.size) {
    queries = window.matchMedia ? WATCHED.map((query) => window.matchMedia(query)) : []
    queries.forEach((mq) => mq.addEventListener?.("change", changed))
    window.addEventListener("look", changed)
  }
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
    if (!listeners.size) {
      queries.forEach((mq) => mq.removeEventListener?.("change", changed))
      queries = undefined
      window.removeEventListener("look", changed)
    }
  }
}

export const usePrefersReducedMotion = () => useSyncExternalStore(subscribe, reducedMotion)
export const useLowPower = () => useSyncExternalStore(subscribe, lowPowerNow)
