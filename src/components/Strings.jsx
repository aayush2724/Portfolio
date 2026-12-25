import { useLayoutEffect, useRef } from "react"
import SoundToggle from "./SoundToggle"
import { reducedMotion } from "../context/motion"
import { pluck } from "../lib/sound"

// Standard tuning, thickest string last as you look down at it.
const STRINGS = [
  ["E", 329.63, "high E"],
  ["B", 246.94, "B"],
  ["G", 196, "G"],
  ["D", 146.83, "D"],
  ["A", 110, "A"],
  ["E", 82.41, "low E"],
]
const GAP = 32

/** Six guitar strings to strum with the pointer. They swing by themselves, and sound when the site's sound is on. */
export default function Strings() {
  const svg = useRef(null)
  const state = useRef(STRINGS.map(() => ({ swing: 0, at: 0.5, since: 0 })))
  const wake = useRef(() => {})

  useLayoutEffect(() => {
    let raf = 0
    const frame = (now) => {
      raf = 0
      const width = svg.current.clientWidth
      let busy = false
      state.current.forEach((s, i) => {
        const t = (now - s.since) / 1000, size = s.swing * Math.exp(-2.6 * t)
        const bend = size > 0.2 ? size * Math.cos(t * (58 - i * 5)) : 0
        busy ||= bend !== 0
        const y = GAP / 2 + i * GAP
        svg.current.children[i].setAttribute("d", `M0 ${y}Q${s.at * width} ${y + bend * 2} ${width} ${y}`)
      })
      if (busy) raf = requestAnimationFrame(frame)
    }
    wake.current = () => (raf ||= requestAnimationFrame(frame))
    const observer = new ResizeObserver(() => wake.current())
    observer.observe(svg.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  function strike(i, at = 0.5, force = 1) {
    if (!reducedMotion()) state.current[i] = { swing: 4 + force * 9, at: Math.min(0.92, Math.max(0.08, at)), since: performance.now() }
    pluck(STRINGS[i][1], 0.25 + force * 0.4)
    wake.current()
  }
  // Every string between the last place of the pointer and this one was crossed.
  const last = useRef(null)
  function move(e) {
    const box = svg.current.getBoundingClientRect(), y = e.clientY - box.top, from = last.current
    last.current = y
    if (from === null) return
    STRINGS.forEach((_, i) => {
      const line = GAP / 2 + i * GAP
      if ((from - line) * (y - line) < 0) strike(i, (e.clientX - box.left) / box.width, Math.min(1, Math.abs(y - from) / 40))
    })
  }
  return (
    <div className="strings">
      <div className="strings-names">
        {STRINGS.map(([name, , title], i) => (
          <button key={title} type="button" aria-label={`Pluck the ${title} string`} onClick={() => strike(i)}>
            {name}
          </button>
        ))}
      </div>
      <div
        className="strings-neck"
        onPointerMove={move}
        onPointerLeave={() => (last.current = null)}
        onPointerDown={(e) => {
          const box = svg.current.getBoundingClientRect()
          strike(Math.min(5, Math.max(0, Math.floor((e.clientY - box.top) / GAP))), (e.clientX - box.left) / box.width)
        }}
      >
        <svg ref={svg} aria-hidden="true" height={GAP * STRINGS.length}>
          {STRINGS.map(([, , title], i) => (
            <path key={title} strokeWidth={1 + i * 0.45} />
          ))}
        </svg>
      </div>
      <p>
        My guitar, in standard tuning. Run the pointer across the strings.
        <SoundToggle labelled />
      </p>
    </div>
  )
}
