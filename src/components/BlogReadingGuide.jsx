import { useEffect, useRef } from "react"
import { usePrefersReducedMotion } from "../context/motion"

export default function BlogReadingGuide({ articleRef }) {
  const guideRef = useRef(null)
  const reducedMotion = usePrefersReducedMotion()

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
      const stride = Math.sin(progress * distance / 36)
      guide.style.setProperty("--guide-progress", `${progress * 100}%`)
      guide.style.setProperty("--guide-stride", `${stride * Math.min(1, progress * 20, (1 - progress) * 20) * 26}deg`)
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

  return (
    <div className="blog-guide" aria-hidden="true">
      <div className="blog-guide-track" ref={guideRef}>
        <div className="blog-guide-walker"><i /><i /><i /><i /><i /><i /></div>
      </div>
    </div>
  )
}
