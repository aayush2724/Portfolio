import { useMemo, useRef, useState } from "react"
import { useInView } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import {
  LEETCODE_SOLVED,
  LEETCODE_SPLIT,
  LEETCODE_ACTIVE_DAYS,
  LEETCODE_STREAK,
  LEETCODE_CALENDAR,
  LAST_SYNCED,
} from "../data/stats"
import CountUp from "./CountUp"
import SectionHead from "./SectionHead"
import ActivityHeatmap from "./ActivityHeatmap"
import { buildGrid } from "../data/contributions"
import { formatDate } from "../data/content"
import { useCodingStats } from "../context/useCodingStats"

const TOPICS = ["Trees", "Graphs", "DP", "Sliding window", "Backtracking", "Binary search", "Stacks", "Tries"]
const MAPS = [
  { key: "github", label: "GitHub" },
  { key: "leetcode", label: "LeetCode" },
]
const LEVELS = [
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["hard", "Hard"],
]

const FULL = 1000 // what the dial goes up to
const TICK = 10 // problems per tick
const SWEEP = 270
const angle = (n) => (n / FULL) * SWEEP - SWEEP / 2
const point = (n, r) => [r * Math.sin((angle(n) * Math.PI) / 180), -r * Math.cos((angle(n) * Math.PI) / 180)]

/** The level a tick belongs to: the easy ones come first on the dial, then medium, then hard. */
function levelAt(n) {
  let sum = 0
  return LEVELS.find(([level]) => n < (sum += LEETCODE_SPLIT[level]))?.[0]
}

/** Solved problems as a rev counter. At first sight its needle sweeps the whole dial, as a car's does at ignition. */
function Dial() {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: 0.4 })
  const names = LEVELS.map(([level, name]) => `${LEETCODE_SPLIT[level]} ${name.toLowerCase()}`).join(", ")
  return (
    <div className="rev-dial" ref={ref} data-seen={seen}>
      <svg viewBox="-100 -100 200 184" role="img" aria-label={`${LEETCODE_SOLVED} problems solved: ${names}`}>
        {Array.from({ length: FULL / TICK + 1 }, (_, i) => {
          const n = i * TICK, long = n % 200 === 0, [x1, y1] = point(n, 97), [x2, y2] = point(n, long ? 83 : 87), level = levelAt(n + TICK / 2)
          return <line key={n} {...{ x1, y1, x2, y2 }} data-level={level} style={{ "--n": i, stroke: level && `var(--${level})` }} />
        })}
        {[0, 200, 400, 600, 800, 1000].map((n) => {
          const [x, y] = point(n, 73)
          return (
            <text key={n} x={x} y={y + 2.6}>
              {n}
            </text>
          )
        })}
        <path className="needle" d="M-1.5 -50 -0.5 -90 0.5 -90 1.5 -50Z" style={{ "--to": angle(LEETCODE_SOLVED) + "deg" }} />
      </svg>
      <p>
        <strong>
          <CountUp end={LEETCODE_SOLVED} />
        </strong>
        problems solved
      </p>
    </div>
  )
}

export default function CodingStatsBold() {
  // LeetCode numbers come straight from the synced JSON. They are NOT fetched
  // from the browser: leetcode.com/graphql sends no CORS headers, so that
  // request failed on every visit and only ever fell back to the same JSON —
  // while still sending each visitor's IP to LeetCode for nothing.
  const [map, setMap] = useState("github")
  const stats = useCodingStats()

  // Both numbers come from the calendar on screen, so they always agree with the one written over it.
  const github = useMemo(() => {
    const { weeks, total, hasData } = buildGrid(stats.github.calendar)
    return { total: hasData ? total : stats.github.contributions, activeDays: weeks.flat().filter((day) => day?.count).length }
  }, [stats.github])

  return (
    <section id="stats" className="scene">
      <SectionHead id="stats" title="Stats" aside={LAST_SYNCED && `LeetCode and GitHub, as of ${formatDate(LAST_SYNCED.slice(0, 10))}.`} />
      <div className="column">
        <div className="gauges">
          <Dial />
          <div className="gauge-side">
            <dl className="split">
              {LEVELS.map(([level, name]) => (
                <div key={level}>
                  <dt>
                    <i style={{ background: `var(--${level})` }} /> {name}
                  </dt>
                  <dd>{LEETCODE_SPLIT[level]}</dd>
                </div>
              ))}
            </dl>
            <ul className="tags" aria-label="Topics">
              {TOPICS.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
            <div className="figures">
              <p>
                <strong>
                  <CountUp end={github.total} />
                </strong>
                contributions in the last 12 months
                <small>
                  {stats.github.repos} public repos, {github.activeDays} active days
                </small>
              </p>
              <p>
                <strong>
                  <CountUp end={LEETCODE_STREAK} />
                </strong>
                days in a row on LeetCode
                <small>{LEETCODE_ACTIVE_DAYS} active days in total</small>
              </p>
            </div>
          </div>
        </div>

        {/* One activity map, two sources */}
        <div className="heat-top">
          <div className="segments" role="group" aria-label="Activity source">
            {MAPS.map((m) => (
              <button key={m.key} type="button" aria-pressed={map === m.key} onClick={() => setMap(m.key)}>
                {m.label}
              </button>
            ))}
          </div>
          <a className="quiet-link" href="https://github.com/aayush2724" target="_blank" rel="noopener noreferrer">
            github.com/aayush2724 <ArrowUpRight size={18} strokeWidth={1.75} />
          </a>
        </div>
        {map === "github" ? (
          <ActivityHeatmap key="github" title="GitHub contributions" unit="contribution" calendar={stats.github.calendar} fallbackTotal={stats.github.contributions} />
        ) : (
          <ActivityHeatmap key="leetcode" title="LeetCode submissions" unit="submission" color="var(--heat-2)" note="2 accounts combined" calendar={LEETCODE_CALENDAR} />
        )}
      </div>
    </section>
  )
}
