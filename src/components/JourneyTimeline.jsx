import { useLayoutEffect, useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion"
import { ArrowLeft, ArrowRight, X } from "lucide-react"
import SectionHead from "./SectionHead"
import { MILESTONES } from "../data/milestones"
import { useLook } from "../lib/look"

const years = [...new Set(MILESTONES.map((m) => m.year))]

/**
 * A drive past twelve billboards: the section pins while the page scrolls, and
 * that vertical scroll pulls the street sideways under our car, seen from above.
 * The skyline across the bay is far away, so it moves much less.
 */
export default function JourneyTimeline() {
  const route = useRef(null)
  const track = useRef(null)
  const sky = useRef(null)
  const dialog = useRef(null)
  const { paint } = useLook()
  const [index, setIndex] = useState(0)
  const [travel, setTravel] = useState(0)
  const [ends, setEnds] = useState([0, 0])
  const [drift, setDrift] = useState(0)
  const current = MILESTONES[index]
  const { scrollYProgress } = useScroll({ target: route, offset: ["start start", "end end"] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -travel])
  // The car pulls up just before the current stop: first stop at the start, last at the end.
  const carX = useTransform(scrollYProgress, [0, 1], [ends[0], ends[1] - travel])
  const skyX = useTransform(scrollYProgress, [0, 1], [0, -drift])
  const last = MILESTONES.length - 1
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (travel) setIndex(Math.round(p * last))
  })

  // How far the row must slide: its full width minus what the lane shows.
  useLayoutEffect(() => {
    const row = track.current
    const measure = () => {
      const width = row.parentElement.clientWidth
      // On a phone the row scrolls horizontally on its own.
      setTravel(Math.max(0, row.offsetWidth - width))
      setDrift(Math.max(0, sky.current.offsetWidth - width))
      const centre = (el) => el.offsetLeft + el.offsetWidth / 2 - 92
      setEnds([centre(row.firstElementChild), centre(row.lastElementChild)])
    }
    measure()
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(measure)
    observer.observe(row.parentElement)
    return () => observer.disconnect()
  }, [])

  function go(i) {
    const target = (i + MILESTONES.length) % MILESTONES.length
    setIndex(target)
    const row = track.current
    if (!travel && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: (target / last) * (row.scrollWidth - row.clientWidth), behavior: "instant" })
      return
    }
    const top = route.current.getBoundingClientRect().top + window.scrollY + (target / last) * travel
    if (window.__lenis) window.__lenis.scrollTo(top)
    else window.scrollTo?.({ top, behavior: "smooth" })
  }
  const pager = (
    <div className="pager">
      <button type="button" className="btn icon" aria-label="Previous stage" onClick={() => go(index - 1)}>
        <ArrowLeft size={20} strokeWidth={1.75} />
      </button>
      <span aria-live="polite">
        {index + 1} of {MILESTONES.length}
      </span>
      <button type="button" className="btn icon" aria-label="Next stage" onClick={() => go(index + 1)}>
        <ArrowRight size={20} strokeWidth={1.75} />
      </button>
    </div>
  )
  return (
    <section id="journey" className="scene">
      <SectionHead id="journey" title="The journey" aside="From my first program in 2023 to today." />
      <div ref={route} style={{ height: travel ? `calc(100svh + ${travel}px)` : undefined }}>
        <div className="journey-pin">
          <motion.div ref={sky} className="journey-sky" style={{ x: skyX }} aria-hidden="true" />
          <div className="journey-tools column">
            <div className="segments">
              {years.map((y) => (
                <button key={y} type="button" aria-pressed={current.year === y} onClick={() => go(MILESTONES.findIndex((m) => m.year === y))}>
                  {y}
                </button>
              ))}
            </div>
            {pager}
          </div>
          <div className="journey-lane">
            <motion.ol ref={track} className="journey-cards" style={{ x }} onScroll={(event) => {
              const row = event.currentTarget
              const distance = row.scrollWidth - row.clientWidth
              if (distance > 0) setIndex(Math.round(Math.max(0, Math.min(1, row.scrollLeft / distance)) * last))
            }}>
              {MILESTONES.map((m, i) => (
                <li key={m.title} className="journey-stop" data-here={i === index || undefined}>
                  <button
                    type="button"
                    className="journey-card"
                    aria-haspopup="dialog"
                    onFocus={() => go(i)}
                    onClick={() => {
                      go(i)
                      dialog.current.showModal()
                    }}
                  >
                    <img src={m.image} loading="lazy" alt="" />
                    <small>
                      Stage {i + 1}, {m.year}
                    </small>
                    <strong>{m.title}</strong>
                  </button>
                </li>
              ))}
            </motion.ol>
            <div className="journey-road" aria-hidden="true">
              <motion.span className="journey-street" style={{ x, width: `calc(100% + ${travel}px)` }} />
              <motion.span className="journey-car" style={{ x: carX }}>
                <i className="journey-beam" />
                <img src="/city/car-top.webp" alt="" />
                {paint && <i className="car-paint top" />}
              </motion.span>
            </div>
          </div>
        </div>
      </div>
      <dialog ref={dialog} className="sheet journey-sheet" aria-labelledby="stage-title" data-lenis-prevent="">
        <img src={current.image} alt="" />
        <button type="button" className="btn icon" aria-label="Close stage" onClick={() => dialog.current.close()}>
          <X size={20} strokeWidth={1.75} />
        </button>
        <p className="muted">
          Stage {index + 1}, {current.year}
        </p>
        <h3 id="stage-title">{current.title}</h3>
        <p>{current.description}</p>
        {pager}
      </dialog>
    </section>
  )
}
