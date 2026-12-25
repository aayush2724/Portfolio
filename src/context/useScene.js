import { useEffect, useState } from "react"
import { SECTION_ORDER } from "../data/places"

/** The id of the home section across the middle of the screen, or null. */
export function useScene(enabled) {
  const [id, setId] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    let raf = 0
    const read = () => {
      raf = 0
      const mid = window.innerHeight / 2
      let current = null
      for (const sid of SECTION_ORDER) {
        const el = document.getElementById(sid)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= mid && r.bottom > mid) current = sid
      }
      setId(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [enabled])
  return id
}
