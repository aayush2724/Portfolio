import { useEffect } from "react"
import Lenis from "lenis"
import { coarsePointer, usePrefersReducedMotion } from "./motion"

/**
 * Global smooth/inertia scrolling. Call once near the root (e.g. in App).
 *
 * Touch devices are skipped entirely: mobile browsers already scroll on the
 * compositor thread, so layering Lenis on top adds a permanent rAF loop and
 * moves scrolling back onto the main thread — the single biggest source of
 * mobile scroll lag.
 */
export function useLenis() {
  const still = usePrefersReducedMotion()
  useEffect(() => {
    if (coarsePointer() || still) return

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      wheelMultiplier: 1,
      syncTouch: false,
      // Route #anchor clicks through Lenis so in-page nav glides instead of
      // the native jump fighting the rAF loop mid-flight.
      anchors: true,
    })

    window.__lenis = lenis

    let rafId
    const raf = (time) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      delete window.__lenis
    }
  }, [still])
}
