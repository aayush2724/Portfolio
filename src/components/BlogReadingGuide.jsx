import { useEffect, useRef } from "react"
import { usePrefersReducedMotion } from "../context/motion"
import { useLook } from "../lib/look"

/** How far the reader is, as our car on the road beside the text. */
export default function BlogReadingGuide({ articleRef }) {
  const guideRef = useRef(null)
  const reducedMotion = usePrefersReducedMotion()
  const { paint } = useLook()

  useEffect(() => {
    const article = articleRef.current
    const guide = guideRef.current
    if (reducedMotion || !article || !guide) return

    let frame = 0
    function draw() {
      frame = 0
      const { top, height } = article.getBoundingClientRect()
      const start = window.innerHeight * 0.3
      const distance = Math.max(1, height - window.innerHeight * 0.55)
      const progress = Math.max(0, Math.min(1, (start - top) / distance))
      guide.style.setProperty("--read", progress)
    }

    function update() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const observer = new ResizeObserver(update)
    observer.observe(article)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    update()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [articleRef, reducedMotion])

  if (reducedMotion) return null
  return (
    <div className="reading" aria-hidden="true">
      <div className="reading-road" ref={guideRef}>
        <span className="reading-car">
          <img src="/city/car-top.webp" alt="" />
          {paint && <i className="car-paint top" />}
        </span>
      </div>
    </div>
  )
}
