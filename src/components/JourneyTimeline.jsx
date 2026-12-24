import { useLayoutEffect, useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion"
import { ArrowLeft, ArrowRight, Bus, Maximize2, X } from "lucide-react"
import SectionHead from "./SectionHead"
import { MILESTONES } from "../data/milestones"

const years = [...new Set(MILESTONES.map((m) => m.year))]
const stage = (i) => "Stage " + String(i + 1).padStart(2, "0")

/**
 * A bus route: the section pins while the page scrolls, and that vertical
 * scroll drives the stops sideways past a bus parked on the lane.
 */
export default function JourneyTimeline() {
  const route = useRef(null)
  const track = useRef(null)
  const dialog = useRef(null)
  const [index, setIndex] = useState(0)
  const [travel, setTravel] = useState(0)
  const [ends, setEnds] = useState([0, 0])
  const current = MILESTONES[index]
  const { scrollYProgress } = useScroll({ target: route, offset: ["start start", "end end"] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -travel])
  // The bus pulls up just before the current stop: first stop at the start, last at the end.
  const busX = useTransform(scrollYProgress, [0, 1], [ends[0], ends[1] - travel])
  const last = MILESTONES.length - 1
  useMotionValueEvent(scrollYProgress, "change", (p) => setIndex(Math.round(p * last)))

  // How far the row must slide: its full width minus what the lane shows.
  useLayoutEffect(() => {
    const row = track.current
    const measure = () => {
      setTravel(Math.max(0, row.scrollWidth - row.parentElement.clientWidth))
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
    const top = route.current.getBoundingClientRect().top + window.scrollY + (target / last) * travel
    if (window.__lenis) window.__lenis.scrollTo(top)
    else window.scrollTo?.({ top, behavior: "smooth" })
  }
  const controls = (
    <div className="journey-pager">
      <button aria-label="Previous stage" onClick={() => go(index - 1)}>
        <ArrowLeft />
      </button>
      <span aria-live="polite">
        {index + 1} / {MILESTONES.length}
      </span>
      <button aria-label="Next stage" onClick={() => go(index + 1)}>
        <ArrowRight />
      </button>
    </div>
  )
  const tools = (
    <div className="journey-tools">
      <div className="journey-years">
        {years.map((y) => (
          <button
            key={y}
            aria-pressed={current.year === y}
            onClick={() => go(MILESTONES.findIndex((m) => m.year === y))}
          >
            {y}
          </button>
        ))}
      </div>
      {controls}
    </div>
  )
  return (
    <section id="journey" className="relative py-24">
      <div className="mx-auto max-w-6xl px-5 md:px-16">
        <SectionHead id="journey" path="~/journey.log" meta="2023 — 2026" title="The *journey*" className="!mb-0" />
      </div>
      <div ref={route} className="journey-route" style={{ height: `calc(100svh + ${travel}px)` }}>
        <div className="journey-pin">
          <div className="mx-auto w-full max-w-6xl px-5 md:px-16">{tools}</div>
          <div className="journey-lane">
            <motion.ol ref={track} className="journey-cards" style={{ x }}>
              {MILESTONES.map((m, i) => (
                <li key={m.title} className="journey-stop" data-here={i === index || undefined}>
                  <button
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
                      {stage(i)} · {m.year} <Maximize2 size={15} />
                    </small>
                    <strong>{m.title}</strong>
                  </button>
                  <span className="journey-sign" aria-hidden="true">
                    {i + 1}
                  </span>
                </li>
              ))}
            </motion.ol>
            <motion.span className="journey-bus" aria-hidden="true" style={{ x: busX }}>
              <Bus size={30} />
            </motion.span>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl">
        <dialog ref={dialog} className="journey-detail" aria-labelledby="stage-title" data-lenis-prevent="">
          <button className="journey-close" aria-label="Close stage" onClick={() => dialog.current.close()}>
            <X />
          </button>
          <img src={current.image} alt="" />
          <div>
            <small>
              {stage(index)} · {current.year}
            </small>
            <h3 id="stage-title">{current.title}</h3>
            <p>{current.description}</p>
            {controls}
          </div>
        </dialog>
      </div>
    </section>
  )
}
