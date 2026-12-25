import { useLayoutEffect, useRef } from "react"
import Dash from "../world/play/dash"
import { COURSES, lapTime } from "../world/play/race"
import { destinations, services, stars } from "../three/drive"

const PLACES = [...destinations, ...services].map((s) => ({ ...s, big: Boolean(s.question) || services.includes(s) }))
export const clock = (hour) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`
const number = (n) => Math.round(n).toLocaleString("en-US")
/** Writes only what changed, so the page is not laid out again in every frame. */
const put = (el, text) => { if (el.textContent !== text) el.textContent = text }

/** The instruments over the picture. They follow the game frame by frame, so React only draws what holds them. */
export default function WorldHud({ paint, done, race, onMap, onDrift }) {
  const radar = useRef(), dial = useRef(), where = useRef(), next = useRef(), drift = useRef(), board = useRef(), count = useRef(), card = useRef()
  const latest = useRef()
  latest.current = { done, onDrift }

  // Comes and goes with the elements it writes to, so no late frame finds them gone.
  useLayoutEffect(() => {
    const dash = new Dash(radar.current, dial.current, { places: PLACES, stars })
    let tick = 0, points = 0, until = 0
    paint.current = (g) => {
      dash.paint(g, { found: latest.current.done, goal: g.goal, gates: g.gates })
      if (tick++ % 12 === 0) {
        where.current.textContent = `${g.area} · ${clock(g.hour)}${g.rain > 0.2 ? " · Rain" : ""}`
        dial.current.hidden = g.mode === "walk"
        const [dot, name, way] = next.current.children
        next.current.hidden = !g.goal || Boolean(g.gates || card.current)
        if (g.goal) {
          dot.style.background = g.goal.color
          name.textContent = g.goal.place
          const far = Math.hypot(g.goal.x - g.x, g.goal.z - g.z)
          way.textContent = far > 950 ? `${(far / 1000).toFixed(1)} km` : `${Math.round(far / 10) * 10} m`
        }
      }
      // A race: your place, the lap, the clock, and the order of the field.
      const { race: r } = g
      board.current.hidden = !r
      count.current.hidden = !r?.count && !r?.wrong
      if (card.current) card.current.dataset.stage = !r ? "dark" : r.count || r.time > 0 ? "gone" : "open"
      if (r) {
        const [place, lap, time, order] = board.current.children
        put(place.firstChild, String(r.place))
        put(place.lastChild, `/${r.of}`)
        put(lap, r.laps > 1 ? `Lap ${r.lap}/${r.laps}` : `${(r.left / 1000).toFixed(1)} km left`)
        put(time, lapTime(r.time))
        r.names.forEach((name, i) => { put(order.children[i], name || "You"); order.children[i].dataset.me = String(!name) })
        put(count.current, r.count || "Wrong way")
        count.current.dataset.wrong = String(!r.count)
      }
      // A slide counts once it is worth something, and its score stays up for a moment after it ends.
      if (g.driftOn && g.drift > 120) {
        points = g.drift
        until = performance.now() + 1500
        drift.current.lastChild.textContent = number(points)
      } else if (points) {
        latest.current.onDrift(Math.round(points))
        points = 0
      }
      drift.current.hidden = performance.now() > until || !count.current.hidden
      drift.current.dataset.live = String(points > 0)
    }
    return () => { paint.current = null }
  }, [paint])

  return (
    <>
      <p className="next-stop" ref={next} hidden>
        <i /> <b /> <span />
      </p>
      <p className="drift" ref={drift} hidden>
        Drift <b />
      </p>
      <div className="race" ref={board} hidden aria-hidden="true">
        <p className="place"><b /><span /></p>
        <p />
        <p />
        <ol><li /><li /><li /><li /></ol>
      </div>
      <p className="count" ref={count} hidden aria-hidden="true" />
      {race && (
        <p className="card" ref={card} role="status" data-stage="dark" key={race.id + race.start}>
          <b>{COURSES[race.id].name}</b>
          {race.rivals.map((r) => r.name).join(", ")} and you
        </p>
      )}
      <div className="corner">
        <p ref={where} />
        <button className="radar" aria-label="Open street map" onClick={onMap}>
          <canvas ref={radar} aria-hidden="true" />
        </button>
      </div>
      <canvas className="dial" ref={dial} aria-hidden="true" />
    </>
  )
}
