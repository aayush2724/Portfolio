import { useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react"
import SectionHead from "./SectionHead"
import { MILESTONES } from "../data/milestones"

const years = [...new Set(MILESTONES.map((m) => m.year))]
const stage = (i) => "Stage " + String(i + 1).padStart(2, "0")

export default function JourneyTimeline() {
  const track = useRef(null)
  const dialog = useRef(null)
  const [index, setIndex] = useState(0)
  const current = MILESTONES[index]
  function go(i) {
    const row = track.current
    const target = (i + MILESTONES.length) % MILESTONES.length
    setIndex(target)
    row.scrollTo({ left: row.children[target].offsetLeft - row.children[0].offsetLeft })
  }
  function sync() {
    const row = track.current
    const step = row.children[1].offsetLeft - row.children[0].offsetLeft
    if (step) setIndex(Math.max(0, Math.min(MILESTONES.length - 1, Math.round(row.scrollLeft / step))))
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
  return (
    <section id="journey" className="relative px-5 py-24 md:px-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead id="journey" path="~/journey.log" meta="2023 — 2026" title="The *journey*" />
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
        <div ref={track} className="journey-cards" onScroll={sync}>
          {MILESTONES.map((m, i) => (
            <button
              key={m.title}
              className="journey-card"
              aria-haspopup="dialog"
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
          ))}
        </div>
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
