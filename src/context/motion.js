import { useEffect, useState } from "react"

const asks = (query) => typeof window !== "undefined" && window.matchMedia(query).matches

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

/** Keeps one of the answers above current while the screen, the device or the visitor's choice changes. */
function useAnswer(read) {
  const [answer, setAnswer] = useState(read)
  useEffect(() => {
    const update = () => setAnswer(read())
    const queries = WATCHED.map((query) => window.matchMedia(query))
    update()
    queries.forEach((mq) => mq.addEventListener("change", update))
    window.addEventListener("look", update)
    return () => {
      queries.forEach((mq) => mq.removeEventListener("change", update))
      window.removeEventListener("look", update)
    }
  }, [read])
  return answer
}

/** Returns true if nothing should move. Use to disable heavy effects. */
export const usePrefersReducedMotion = () => useAnswer(reducedMotion)

/**
 * Single switch for "strip the expensive candy".
 * Gates scroll-linked transforms, infinite loops, blurs and blend modes that
 * a phone GPU cannot composite at 60fps.
 */
export const useLowPower = () => useAnswer(lowPowerNow)
