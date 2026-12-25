import { useEffect, useState } from "react"

export function useTopbar() {
  const [hidden, setHidden] = useState(false)

  // Out of the way while reading down the page, back on any scroll up. One frame at
  // a time, so a fast flick cannot queue a state update per scroll event.
  useEffect(() => {
    let lastY = window.scrollY
    let raf = 0
    const read = () => {
      raf = 0
      const y = window.scrollY
      if (Math.abs(y - lastY) < 4 && y > 160) return
      setHidden(y > lastY && y > 160)
      lastY = y
    }
    const onScroll = () => (raf ||= requestAnimationFrame(read))
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => {
    document.documentElement.toggleAttribute("data-reading", hidden)
    return () => document.documentElement.removeAttribute("data-reading")
  }, [hidden])

  return hidden
}
