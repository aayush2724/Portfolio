import { useEffect, useRef, useState } from "react"
import { Check } from "lucide-react"
import { AREA, route } from "../world/play/chart"
import { arrow, cityMap, mark, way } from "../world/play/dash"
import { extras, pointsOfInterest, services, stars, stops } from "../three/drive"
import { caseStudies } from "../data/caseStudies"
import { POSTS } from "../data/posts"

const percent = (v, from, size) => `${(((v - from) / size) * 100).toFixed(2)}%`

/** The whole city from above, with every stop to jump or drive to. */
export default function WorldMap({ found, here, goal, onTravel, onGuide }) {
  const canvas = useRef()
  const [drive, setDrive] = useState(false)
  const go = drive ? onGuide : onTravel

  useEffect(() => {
    const el = canvas.current, g = el.getContext("2d")
    if (!g) return
    el.width = AREA.w
    el.height = AREA.h
    g.drawImage(cityMap(), 0, 0)
    g.translate(-AREA.x, -AREA.z)
    const px = Math.max(1, AREA.w / (el.clientWidth || AREA.w)) // one pixel on the screen, in metres
    if (goal) way(g, route(here, goal), 3 * px)
    stars.forEach((s, i) => { if (!found.includes(i)) mark(g, s.x, s.z, 2.4 * px, "#ffd23c") })
    for (const s of extras) mark(g, s.x, s.z, 2.4 * px, found.includes(s.name) ? "#58f0a7" : s.color)
    g.font = `600 ${11.5 * px}px Inter, sans-serif`
    g.textAlign = "center"
    g.lineWidth = 3 * px
    g.strokeStyle = "#0b0e12"
    g.fillStyle = "#f5f2ea"
    for (const p of pointsOfInterest) {
      const half = g.measureText(p.name).width / 2 + 6 * px, x = Math.min(Math.max(p.x, AREA.x + half), AREA.x + AREA.w - half), y = p.z + (p.z > 0 ? 18 : -9) * px
      g.strokeText(p.name, x, y)
      g.fillText(p.name, x, y)
    }
    arrow(g, here.x, here.z, 6 * px, -here.angle)
  }, [found, here, goal])

  return (
    <>
      <div className="switch" role="group" aria-label="How to get there">
        <button aria-pressed={!drive} onClick={() => setDrive(false)}>Jump there</button>
        <button aria-pressed={drive} onClick={() => setDrive(true)}>Show me the way</button>
      </div>
      <div className="atlas">
        <div className="chart">
          <canvas ref={canvas} aria-hidden="true" />
          {/* The list beside the map holds the same stops for keyboards and screen readers. */}
          {[...stops, ...services].map((s) => (
            <button key={s.name} aria-hidden="true" tabIndex={-1} title={s.place} style={{ left: percent(s.x, AREA.x, AREA.w), top: percent(s.z, AREA.z, AREA.h), background: s.color }} onClick={() => go(s)}>
              {found.includes(s.name) ? <Check size={14} strokeWidth={3} /> : s.name[0]}
            </button>
          ))}
        </div>
        <div className="places">
          {stops.map((s) => (
            <button key={s.name} onClick={() => go(s)}>
              <i style={{ background: s.color }} />
              <span>
                {s.name}
                <small>{s.place}</small>
              </span>
              {found.includes(s.name) && <Check size={16} aria-label="done" />}
            </button>
          ))}
          {services.map((s) => (
            <button key={s.name} onClick={() => go(s)}>
              <i style={{ background: s.color }} />
              <span>{s.place}</span>
            </button>
          ))}
          <details>
            <summary>
              Studios and reading spots · {extras.filter((s) => found.includes(s.name)).length}/{extras.length}
            </summary>
            {extras.map((s) => (
              <button key={s.name} onClick={() => go(s)}>
                <i style={{ background: s.color }} />
                <span>{s.project ? caseStudies[s.index]?.name : POSTS[s.index]?.title || s.name}</span>
                {found.includes(s.name) && <Check size={16} aria-label="done" />}
              </button>
            ))}
          </details>
        </div>
      </div>
    </>
  )
}
