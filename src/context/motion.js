import { useEffect, useState } from "react"

/**
 * True when the device is a touch/phone-class device.
 * Evaluated synchronously on first render so heavy effects are never mounted
 * and then torn down (mounting them for one frame is what caused the jank).
 */
export const coarsePointer = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches

// Read the media query rather than innerWidth: when the viewport changes, the
// query's change event can fire before innerWidth reflects the new size, and
// a hook that re-reads innerWidth there sticks on the stale answer.
const smallScreen = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches

export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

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
export const lowPowerNow = () => coarsePointer() || smallScreen() || reducedMotion() || weakHardware()

/**
 * Single switch for "strip the expensive candy".
 * Gates scroll-linked transforms, infinite loops, blurs and blend modes that
 * a phone GPU cannot composite at 60fps.
 */
export function useLowPower() {
  const [low, setLow] = useState(
    () => coarsePointer() || smallScreen() || reducedMotion() || weakHardware()
  )

  useEffect(() => {
    const mqs = [
      window.matchMedia("(pointer: coarse)"),
      window.matchMedia("(prefers-reduced-motion: reduce)"),
      window.matchMedia("(max-width: 767px)"),
    ]
    const update = () =>
      setLow(coarsePointer() || smallScreen() || reducedMotion() || weakHardware())

    mqs.forEach((mq) => mq.addEventListener("change", update))
    return () => mqs.forEach((mq) => mq.removeEventListener("change", update))
  }, [])

  return low
}

/** Returns true if the user prefers reduced motion. Use to disable heavy effects. */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(reducedMotion)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const handler = (e) => setReduced(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  return reduced
}
