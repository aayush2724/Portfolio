import { useLayoutEffect, useRef, useState } from "react"
import { CHART, PLACES, SECTIONS, along, wayLength } from "../data/places"
import { reducedMotion } from "../context/motion"

const ACROSS = 400 // metres from the left edge of the radar to the right
const PARKED = 0.3 // the share of a section the car waits at its place
const JUMP = 1500 // metres; a longer leap, from the menu say, is not driven

// The tour in one line: how far along it each place is.
const starts = []
SECTIONS.reduce((sum, { way }, i) => (starts[i] = sum + (way ? wayLength(way) : 0)), 0)

const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const about = (metres) => Math.round(metres / 10) * 10 + " m"
const points = (way) => way.map((p) => p.join(",")).join(" ")

/**
 * The game's radar. The car waits at the place of the section on screen, then
 * drives the streets to the next one while the visitor scrolls there.
 */
export default function Radar() {
  const box = useRef(null), world = useRef(null), north = useRef(null), left = useRef(null)
  const [at, setAt] = useState(0)

  useLayoutEffect(() => {
    let raf = 0, last = 0, tops = [], scale = 1, w = 0, h = 0
    let spot = null, angle = 0 // where the car is: metres along the tour, and its heading

    const measure = () => {
      tops = SECTIONS.map(({ id }) => {
        const el = document.getElementById(id)
        return el ? el.getBoundingClientRect().top + window.scrollY : Infinity
      })
      tops.push(document.documentElement.scrollHeight)
      w = box.current.clientWidth
      h = box.current.clientHeight
      scale = w / ACROSS
      world.current.style.width = CHART.width * scale + "px"
      world.current.style.height = CHART.height * scale + "px"
      wake()
    }
    const frame = (now) => {
      raf = 0
      if (!tops.length) return // scrolled before the first measuring, when the page opens at a section
      const y = window.scrollY + window.innerHeight / 2
      let i = tops.length - 2
      while (i > 0 && tops[i] > y) i--
      setAt(i)
      if (!SECTIONS[i].place || !w) return
      const next = SECTIONS[i + 1]
      const share = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i]) - PARKED) / (1 - PARKED))
      const goal = starts[i] + (next ? share * wayLength(next.way) : 0)

      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const leap = spot === null || Math.abs(goal - spot) > JUMP || reducedMotion()
      spot = leap ? goal : spot + (goal - spot) * (1 - Math.exp(-7 * dt))
      if (Math.abs(goal - spot) < 0.4) spot = goal

      // The leg the car is on, which can still be the one before the section on screen.
      let leg = 0
      while (leg < SECTIONS.length - 1 && (!SECTIONS[leg].way || starts[leg] < spot)) leg++
      const { way } = SECTIONS[leg]
      const car = along(way, spot - (starts[leg] - wayLength(way)))
      const off = turn(angle, car.angle)
      angle = leap || Math.abs(off) < 0.004 ? car.angle : angle + off * (1 - Math.exp(-7 * dt))

      world.current.style.transform = `translate(${w / 2}px, ${h * 0.62}px) rotate(${angle}rad) translate(${(CHART.x - car.x) * scale}px, ${(CHART.z - car.z) * scale}px)`
      // North slides along the frame of the radar.
      const nx = Math.sin(angle), ny = -Math.cos(angle), reach = Math.min((w / 2 - 14) / Math.abs(nx), (h / 2 - 14) / Math.abs(ny))
      north.current.style.transform = `translate(${nx * reach}px, ${ny * reach}px)`
      if (left.current) left.current.firstChild.data = about(starts[i + 1] - spot)
      if (spot !== goal || angle !== car.angle) raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    // The sections load one after the other, so the page keeps growing for a while.
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    observer.observe(box.current)
    window.addEventListener("scroll", wake, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", wake)
      cancelAnimationFrame(raf)
    }
  }, [])

  const next = SECTIONS[at].place && SECTIONS[at + 1]
  return (
    <div className="minimap" data-on={Boolean(SECTIONS[at].place)}>
      {next && (
        <a className="minimap-next" href={"#" + next.id} aria-label={"Next: " + next.label}>
          <i className="dot" style={{ background: next.color }} />
          {next.label}{" "}
          <span key={next.id} ref={left}>
            {about(wayLength(next.way))}
          </span>
        </a>
      )}
      <a className="minimap-map" ref={box} href="#hq" aria-label="Open the city map">
        <span className="minimap-world" ref={world}>
          <svg viewBox={`${CHART.x} ${CHART.z} ${CHART.width} ${CHART.height}`} fill="none" strokeLinejoin="round" strokeLinecap="round">
            {next && (
              <>
                <polyline points={points(next.way)} stroke="#0c0e12" strokeOpacity="0.55" strokeWidth="24" />
                <polyline points={points(next.way)} style={{ stroke: "var(--accent)" }} strokeWidth="14" />
              </>
            )}
            {Object.values(PLACES).map(({ id, color, spot: [x, z] }) => (
              <circle key={id} cx={x} cy={z} r="13" fill={color} stroke="#fff" strokeWidth="4" />
            ))}
          </svg>
        </span>
        <svg className="minimap-car" viewBox="0 0 18 22">
          <path d="M9 1 17 21 9 16.6 1 21Z" fill="#fff" stroke="#0c0e12" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span className="minimap-north" ref={north}>
          N
        </span>
      </a>
    </div>
  )
}
