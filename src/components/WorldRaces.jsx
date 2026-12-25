import { Trophy } from "lucide-react"
import { COURSES, lapTime } from "../world/play/race"
import { drivers } from "../three/drive"

const PLACE = ["", "1st", "2nd", "3rd", "4th"]
/** Who you meet where: the climb suits the off-roaders. */
const FIELD = { city: ["Zee", "Sky", "Isha", "Rio"], bay: ["Luna", "Isha", "Mira", "Zee"], hill: ["Kai", "Nova", "Rio", "Sky"] }
export const rivals = (id, driver) => FIELD[id].filter((name) => name !== driver.name).slice(0, 3).map((name) => drivers.find((d) => d.name === name)).map(({ name, ride }) => ({ name, ride }))

/** The course seen from above, scaled to fit its box. */
function Course({ line }) {
  const xs = line.map((p) => p[0]), zs = line.map((p) => p[1]), x = Math.min(...xs), z = Math.min(...zs), w = Math.max(...xs) - x, h = Math.max(...zs) - z, pad = Math.max(w, h) * 0.08
  return (
    <svg viewBox={`${x - pad} ${z - pad} ${w + 2 * pad} ${h + 2 * pad}`} aria-hidden="true">
      <polyline points={line.map((p) => p.map(Math.round).join(",")).join(" ")} />
      <circle cx={line[0][0]} cy={line[0][1]} r={pad * 0.62} />
    </svg>
  )
}

/** The three courses to pick from. */
export function Races({ records, onStart }) {
  return (
    <>
      <p>You start last, behind three rivals. The streets are closed and nitro is allowed.</p>
      <div className="courses">
        {Object.entries(COURSES).map(([id, { name, about, line, laps, total }]) => {
          const best = records[id]
          return (
            <button key={id} onClick={() => onStart(id)}>
              <Course line={line} />
              <span>
                <b>{name}</b>
                {about}
                <small>
                  {(total / 1000).toFixed(1)} km{laps > 1 ? ` · ${laps} laps` : ""}
                  {best ? ` · Best ${lapTime(best.time)}, ${PLACE[best.place]} place` : " · Not raced yet"}
                </small>
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** Who came where, once you are over the line. */
export function RaceResult({ outcome: { id, order, best }, onAgain, onOther, onLeave }) {
  const place = order.findIndex((r) => r.me) + 1
  return (
    <>
      <p className="verdict">
        {place === 1 && <Trophy size={28} />}
        <b>{PLACE[place]} place</b>
        {COURSES[id].name}{best ? " · New best time" : ""}
      </p>
      <table>
        <tbody>
          {order.map((r, i) => (
            <tr key={r.name} data-me={r.me || undefined}>
              <td>{i + 1}</td>
              <th scope="row">{r.name}</th>
              <td>{r.ride}</td>
              <td>{i ? `+${(r.time - order[0].time).toFixed(2)}` : lapTime(r.time)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="actions">
        <button className="go" onClick={onAgain}>Race again</button>
        <button onClick={onOther}>Other races</button>
        <button onClick={onLeave}>Drive on</button>
      </div>
    </>
  )
}
