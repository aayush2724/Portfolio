import { PlaylistButton } from "./Playlist"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  CloudRain,
  Flag,
  Map,
  Megaphone,
  Menu,
  Music2,
  Play,
  SlidersHorizontal,
  Star,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react"
import Title from "./Title"
import WorldHud from "./WorldHud"
import WorldMap from "./WorldMap"
import { RaceResult, Races, rivals } from "./WorldRaces"
import WorldSocial from "./WorldSocial"
import DriveWorld from "../three/DriveWorld"
import { beep as signal, chime, cleanName, crash, ding, engine, horn, jingle, knock, splash, step, surroundings, thud, tone } from "../three/sfx"
import { stops, stars, drivers, score, canMove, start, arrival, ashore, beside, destinations, maxXP, harbor } from "../three/drive"
import { PLACES } from "../data/places"
import { BERTH } from "../world/play/boats"
import { FEEL, RANGE, saveFeel, savedFeel } from "../world/play/feel"
import { COURSES, slot } from "../world/play/race"
import { groundAt } from "../world/play/solids"
import { RIDES } from "../world/play/vehicle"
import { LEVELS, savedLevel, saveLevel } from "../world/level"
import { caseStudies } from "../data/caseStudies"
import { achievements } from "../data/storyData"
import { MILESTONES } from "../data/milestones"
import { LEETCODE_SOLVED, LEETCODE_SPLIT, LEETCODE_CALENDAR } from "../data/stats"
import { MD_CTX, renderMarkdown } from "./GithubReadme"

import { POSTS, NOW } from "../data/posts"
import ActivityHeatmap from "./ActivityHeatmap"
import { useCodingStats } from "../context/useCodingStats"
import ErrorBoundary from "./ErrorBoundary"

const controls = { ArrowLeft: "a", ArrowUp: "w", ArrowRight: "d", ArrowDown: "s", " ": "space" }
const HELD = ["w", "a", "s", "d", "space", "shift"]
const HOURS = { Morning: 8, Noon: 13, Sunset: 17.6, Night: 21.5 }
const CLASSES = { gt: "Grand tourer", rover: "Off-roader", wedge: "Supercar", muscle: "Muscle car" }
const STATS = [
  ["Power", (r) => r.power, (r) => `${Math.round(r.power / 745.7)} hp`],
  ["Top speed", (r) => r.top, (r) => `${Math.round(r.top * 3.6)} km/h`],
  ["Grip", (r) => r.grip],
  ["Drift", (r) => r.loose],
]
/** Where this car stands among the eight, from a third to a full bar. */
const rank = (of, ride) => {
  const all = Object.values(RIDES).map(of), low = Math.min(...all), high = Math.max(...all)
  return 0.34 + (0.66 * (of(ride) - low)) / (high - low)
}
// Side lots beyond the last post only offer a stamp, so they are not counted.
const NAME_IDEAS = ["Turbo", "Pixel", "Byte", "Comet", "Nitro", "Glitch"]
const nameKey = "aayush-island-name"
function loadName() {
  try {
    return cleanName(localStorage.getItem(nameKey) || "")
  } catch {
    return ""
  }
}
function Discovery({ stop, found, award }) {
  const project = stop.project ? caseStudies[stop.index] : null
  const post = POSTS[stop.index]
  return (
    <>
      <button onClick={() => award(stop.name)} disabled={found.includes(stop.name)}>
        {found.includes(stop.name) ? <><Check size={18} /> Stamp collected</> : "Collect stamp · 10 XP"}
      </button>
      {project ? (
        <>
          <h3>{project.name}</h3>
          <p>{project.tagline}</p>
          <p>{project.approach.description}</p>
          <a href={"/work/" + project.id} target="_blank" rel="noreferrer">
            Read case study ↗
          </a>
        </>
      ) : post ? (
        <>
          <h3>{post.title}</h3>
          <article>{renderMarkdown(post.body, MD_CTX)}</article>
        </>
      ) : (
        <a href="/blog">Browse the journal ↗</a>
      )}
    </>
  )
}

function Calendars() {
  const { github } = useCodingStats()
  return (
    <div className="calendars">
      <ActivityHeatmap
        title="GitHub contributions"
        unit="contribution"
        calendar={github.calendar}
        fallbackTotal={github.contributions}
      />
      <ActivityHeatmap
        title="LeetCode submissions"
        unit="submission"
        color="255 172 61"
        calendar={LEETCODE_CALENDAR}
      />
    </div>
  )
}
function Details({ name, beep }) {
  if (name === "About")
    return (
      <>
        <p>
          I’m Aayush Kumar, a computer science student at NIE Mysore and president of the OWASP NIE Student
          Chapter. I build backend services and AI tools with Python, FastAPI and LangGraph.
        </p>
        <a href="/resume.pdf">Read my resume ↗</a>
        <a href="#about">More about me →</a>
      </>
    )
  if (name === "Projects")
    return caseStudies.map((p) => (
      <details key={p.id}>
        <summary>{p.name}</summary>
        <p>{p.tagline}</p>
        <b>Challenge</b>
        <p>{p.problem?.description || p.tagline}</p>
        <b>How it works</b>
        <p>{p.approach?.description || p.tags.join(" · ")}</p>
        <a target="_blank" rel="noreferrer" href={"/work/" + p.id}>
          Full case study ↗
        </a>
      </details>
    ))
  if (name === "Journal")
    return POSTS.map((p) => (
      <details key={p.slug}>
        <summary>{p.title}</summary>
        <article>{renderMarkdown(p.body, MD_CTX)}</article>
      </details>
    ))
  if (name === "Journey")
    return MILESTONES.map((m) => (
      <details key={m.title}>
        <summary>
          {m.year} · {m.title}
        </summary>
        <p>{m.description}</p>
      </details>
    ))
  if (name === "Awards")
    return achievements.map((a) => (
      <details key={a.id}>
        <summary>
          {a.title} · {a.tag}
        </summary>
        <p>{a.description}</p>
      </details>
    ))
  if (name === "Now")
    return NOW.sections.map((s) => (
      <details key={s.title}>
        <summary>{s.title}</summary>
        <article>{renderMarkdown(s.body, MD_CTX)}</article>
      </details>
    ))
  if (name === "Skills")
    return (
      <>
        <b>{LEETCODE_SOLVED} LeetCode problems solved</b>
        <p>
          {Object.entries(LEETCODE_SPLIT)
            .map(([k, v]) => v + " " + k)
            .join(" · ")}
        </p>
        <Calendars />
        <b>My toolkit</b>
        <p>React, TypeScript, Node.js, FastAPI, Python, PostgreSQL, Redis, Docker and LangGraph.</p>
      </>
    )
  if (name === "Music")
    return (
      <>
        <p>
          When I’m away from the keyboard, I’m working on Stairway to Heaven. Try a chord on my six-string.
        </p>
        <div className="chords">
          {Object.entries({ Am: [220, 262, 330], C: [262, 330, 392], G: [196, 247, 294] }).map(
            ([chord, notes]) => (
              <button key={chord} onClick={() => notes.forEach((hz) => beep(hz))}>
                {chord}
              </button>
            ),
          )}
        </div>
      </>
    )
  return (
    <>
      <a href="mailto:aayush2615@gmail.com">aayush2615@gmail.com</a>
      <a href="https://github.com/aayush2724">GitHub ↗</a>
      <a href="https://linkedin.com/in/aayush2724">LinkedIn ↗</a>
    </>
  )
}

function Mission({ stop, done, award }) {
  const [retry, setRetry] = useState(false)
  return (
    <section className="mission" aria-live="polite">
      <b>
        {stop.place} · {done ? "50 XP earned" : "50 XP"}
      </b>
      <p>{stop.line}</p>
      {!done && (
        <>
          <b>{stop.question}</b>
          <div className="answers">
            {stop.answers.map((a, i) => (
              <button key={a} onClick={() => (i === stop.correct ? award(stop.name) : setRetry(true))}>
                {a}
              </button>
            ))}
          </div>
          {retry && <small>Look at my hint above and try again.</small>}
        </>
      )}
    </section>
  )
}
const recordKey = "aayush-island-records"
function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(recordKey))
    const races = Object.entries(saved?.races || {}).filter(([id, r]) => COURSES[id] && r?.time > 0 && r.place >= 1 && r.place <= 4)
    return { drift: saved?.drift > 0 ? Number(saved.drift) : 0, races: Object.fromEntries(races) }
  } catch {
    return { drift: 0, races: {} }
  }
}
const saveKey = "aayush-island-v1"
function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey))
    if (Array.isArray(saved))
      return saved.filter(
        (id) =>
          destinations.some((s) => s.name === id) || (Number.isInteger(id) && id >= 0 && id < stars.length),
      )
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  return []
}
const graphicsHelp = {
  "webgl-disabled": "The browser couldn’t start 3D in this tab. Try again or explore the text version.",
  "webgl-color": "This browser lacks the HDR color buffers the city needs. Try an updated browser or graphics driver.",
  "webgl-reset": "The browser reset the graphics several times. Close other graphics-heavy tabs and try again.",
}
/** Where a link like /#world/projects begins: in the car, at that section's place. */
export function dropOff(section) {
  if (!PLACES[section]) return null
  const { place, spot: [x, z], way } = PLACES[section], stop = stops.find((s) => s.place === place), from = way?.at(-2)
  return { x, y: groundAt(x, z, 60).y, z, angle: stop ? stop.angle : Math.atan2(from[0] - x, from[1] - z), speed: 0 }
}
export default function Island({ place, visit, saveVisit }) {
  const [drop] = useState(() => dropOff(place))
  const [vessel, setVessel] = useState((!drop && visit?.vessel) || null)
  const [garage, setGarage] = useState(false)
  const [driver, setDriver] = useState(visit?.driver ?? drivers[0])
  const [parked, setParked] = useState((!drop && visit?.parked) || null)
  const [playing, setPlaying] = useState(Boolean(drop || visit?.playing))
  const [sound, setSound] = useState(visit?.sound ?? true)
  const [playerName, setPlayerName] = useState(loadName)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState("")
  const [problemDetail, setProblemDetail] = useState("")
  const [attempt, setAttempt] = useState(0)
  const [level, setLevel] = useState(() => savedLevel() || "auto")
  const [feel, setFeel] = useState(savedFeel)
  const [goal, setGoal] = useState(null)
  const [records, setRecords] = useState(loadRecords)
  const [news, setNews] = useState(null)
  const [race, setRace] = useState(null) // { id, rivals } while one is on
  const [outcome, setOutcome] = useState(null)
  // The chosen look, wearing the visitor's own name when they typed one.
  const you = useMemo(() => ({ ...driver, character: driver.name, name: playerName.trim() || driver.name }), [driver, playerName])
  useEffect(() => {
    try {
      localStorage.setItem(nameKey, playerName)
    } catch {
      /* Name lasts for this session only. */
    }
  }, [playerName])
  const [panel, setPanel] = useState("")
  const [found, setFound] = useState(loadProgress)
  const done = useMemo(() => new Set(found), [found])
  const xp = score(found)
  const current = destinations.find((s) => s.name === panel)
  const completed = stops.filter((s) => found.includes(s.name)).length
  const starCount = stars.filter((_, i) => found.includes(i)).length
  useEffect(() => {
    try {
      localStorage.setItem(saveKey, JSON.stringify(found))
    } catch {
      /* Keep session progress. */
    }
  }, [found])
  function award(id) {
    if (found.includes(id)) return
    play(jingle)
    setFound((list) => (list.includes(id) ? list : [...list, id]))
    setNews(typeof id === "number" ? "Star found · 10 XP" : stops.some((s) => s.name === id) ? "Challenge complete · 50 XP" : "Stamp collected · 10 XP")
  }
  useEffect(() => {
    if (!news) return
    const id = setTimeout(() => setNews(null), 2800)
    return () => clearTimeout(id)
  }, [news])
  function slide(points) {
    if (points <= records.drift) return
    if (points > 400) setNews(`Best drift yet · ${points.toLocaleString("en-US")}`)
    keep({ ...records, drift: points })
  }
  function keep(next) {
    setRecords(next)
    try {
      localStorage.setItem(recordKey, JSON.stringify(next))
    } catch {
      /* The record lasts for this session only. */
    }
  }
  function finish(order) {
    const { id } = race, place = order.findIndex((r) => r.me) + 1, { time } = order[place - 1], old = records.races[id], best = !old || time < old.time
    setOutcome({ id, best, order: order.map((r) => (r.me ? { ...r, name: you.name, ride: driver.ride } : r)) })
    keep({ ...records, races: { ...records.races, [id]: { time: best ? time : old.time, place: Math.min(place, old?.place ?? 4) } } })
    play(jingle)
    setPanel("Race result")
  }
  const landCar = useRef(visit?.landCar ?? null)
  const turntable = useRef(0)
  const game = useRef(null), paint = useRef(null), hear = useRef(null), loader = useRef()
  const [near, setNear] = useState()
  const keys = useRef(new Set()),
    car = useRef(drop || (visit && (visit.vessel || canMove(visit.car.x, visit.car.z, 0.4, visit.car.y)) ? { ...visit.car } : start())),
    audio = useRef(),
    dialog = useRef()
  const textLink = (
    <a
      className="text-link"
      href="#hero"
      onClick={() => saveVisit({ playing, driver, parked, vessel, landCar: landCar.current, sound, car: { ...car.current, speed: 0 } })}
    >
      <BookOpen size={18} />
      Text version
    </a>
  )

  function context() {
    if (!sound || !window.AudioContext) return null
    const ctx = (audio.current ??= new AudioContext())
    if (ctx.state === "suspended") ctx.resume().catch(() => {}) // rejects if the city closes first
    return ctx
  }
  function play(sfx, ...rest) {
    const ctx = context()
    if (ctx) sfx(ctx, ...rest)
  }
  const beep = (hz) => play((ctx) => tone(ctx, hz))
  const playRef = useRef(play)
  playRef.current = play

  function honk() {
    playRef.current(horn)
    game.current?.people?.greet(game.current.me)
  }

  // Arrival chime whenever a new stop comes into range.
  useEffect(() => {
    if (playing && near) playRef.current(ding)
  }, [playing, near])

  // The engine, the tyres, the wind and whatever the game reports: horns, crashes, splashes.
  const live = ready && playing && sound && !garage && !panel
  const voice = parked ? null : vessel || RIDES[driver.ride].body
  useEffect(() => {
    if (!live || !window.AudioContext) return
    const ctx = (audio.current ??= new AudioContext())
    if (ctx.state === "suspended") ctx.resume().catch(() => {})
    const motor = voice ? engine(ctx, voice) : null, air = surroundings(ctx)
    let walked = 0, last = performance.now(), rival = null
    hear.current = (g) => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), soft = g.kind === "grass" || g.kind === "sand"
      last = now
      motor?.set(g)
      // In a race you also hear whoever is closest.
      if (rival && rival.body !== g.rival?.body) (rival.motor.stop()), (rival = null)
      if (g.rival && !rival) rival = { body: g.rival.body, motor: engine(ctx, g.rival.body) }
      rival?.motor.set({ ...g.rival, vol: 0.7 * g.rival.near ** 2 })
      air.set({ wind: g.wind, slip: g.slip, soft, wet: g.wet, rain: g.rain, boost: g.boost, sea: g.sea, roll: motor ? Math.min(1, g.speed / 160) : 0 })
      if (!motor && (walked += (g.speed / 3.6) * dt) > 0.78) {
        walked = 0
        step(ctx, soft)
      }
      for (const s of g.sounds.splice(0)) {
        if (s.kind === "horn") horn(ctx, 0.4)
        else if (s.kind === "crash") crash(ctx, s.force)
        else if (s.kind === "land") thud(ctx, s.force)
        else if (s.kind === "knock") knock(ctx, s.what)
        else if (s.kind === "beep") signal(ctx, s.hz)
        else if (s.kind === "gate") chime(ctx)
        else splash(ctx)
      }
    }
    return () => {
      hear.current = null
      motor?.stop()
      rival?.motor.stop()
      air.stop()
    }
  }, [live, voice])
  const finishRef = useRef()
  finishRef.current = finish
  const frame = useCallback((g) => {
    paint.current?.(g)
    if (g.result) {
      finishRef.current(g.result)
      g.result = null
    }
    if (hear.current) hear.current(g)
    else g.sounds.length = 0
  }, [])
  // Once the city stands, the text version is fetched too, so that its button opens it at once.
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => {
      import("../TextPortfolio")
      new Image().src = `/city/bridge${window.matchMedia("(max-aspect-ratio: 1/1)").matches ? "-tall" : window.innerWidth >= 2000 ? "-2560" : ""}.webp`
    }, 1500)
    return () => clearTimeout(id)
  }, [ready])
  const progress = useCallback((share, what) => {
    setReady(share >= 1)
    const el = loader.current
    if (!el) return
    el.firstChild.textContent = what || "Opening the city"
    el.lastChild.style.setProperty("--share", share)
    el.setAttribute("aria-valuenow", Math.round(share * 100))
  }, [])

  /** Lines you up on the grid with three rivals. */
  function enter(id) {
    keys.current.clear()
    setVessel(null)
    setParked(null)
    setNear(null)
    car.current = { ...slot(COURSES[id], 3), speed: 0 }
    setRace({ id, rivals: rivals(id, driver), start: performance.now() })
    setPanel("")
  }
  function leave() {
    setRace(null)
    setGarage(false)
    setPlaying(false)
    setPanel("")
  }
  function close() {
    if (panel === "Race result") setRace(null)
    setPanel("")
  }
  function board(kind) {
    if (!["boat", "jet ski"].includes(kind)) return
    keys.current.clear()
    landCar.current = { ...(parked || car.current), speed: 0 }
    setVessel(kind)
    setParked(null)
    car.current = { x: BERTH[kind].x, z: BERTH[kind].z, angle: Math.PI, speed: 0 }
    setNear(null)
    setPanel("")
  }
  function travel(stop) {
    setRace(null)
    setVessel(null)
    car.current = arrival(stop)
    setParked(null)
    setNear(stop)
    setGoal((g) => (g === stop ? null : g))
    setPanel("")
  }
  function guideTo(stop) {
    setGoal(stop)
    setPanel("")
  }
  const changeMode = useCallback(() => {
    const c = car.current
    if (vessel) {
      keys.current.clear()
      car.current = ashore()
      setParked(landCar.current || arrival(harbor))
      setVessel(null)
      setNear(harbor)
    } else if (parked) {
      car.current = { ...parked }
      setParked(null)
    } else {
      setParked({ ...c, speed: 0 })
      car.current = beside(c)
    }
  }, [parked, vessel])
  function open(stop) {
    if (near !== stop) {
      travel(stop)
      return
    }
    beep(523)
    setPanel(stop.name)
  }
  useEffect(() => {
    // Nobody wants an engine humming from a tab they left.
    const hush = () => (document.hidden ? audio.current?.suspend() : audio.current?.resume())?.catch(() => {})
    document.addEventListener("visibilitychange", hush)
    return () => {
      document.removeEventListener("visibilitychange", hush)
      audio.current?.close()
    }
  }, [])
  useEffect(() => {
    if (panel) keys.current.clear()
    if (panel === "Playlist") {
      const player = document.getElementById("drive-playlist")
      const resume = () => setPanel("")
      player.addEventListener("close", resume)
      player.showModal()
      return () => {
        player.removeEventListener("close", resume)
        player.close()
      }
    }
    if (panel) {
      if (!dialog.current.open) dialog.current.showModal()
    } else dialog.current.close()
  }, [panel])
  useEffect(() => {
    const held = keys.current
    function key(e) {
      if (!playing || e.metaKey || e.ctrlKey || e.altKey) return
      const k = controls[e.key] || e.key.toLowerCase()
      if (e.type === "keyup") {
        held.delete(k)
        return
      }
      if (panel === "City map" && k === "m") setPanel("")
      if (panel || garage) return
      // Someone moving through the buttons with Tab still presses them with Space.
      if (k === "space" && e.target.closest?.("button, a")) return
      if (HELD.includes(k)) {
        e.preventDefault()
        held.add(k)
      }
      if (e.repeat) return
      if (k === "e" && near) setPanel(near.name)
      if (k === "f" && !race) changeMode()
      if (k === "g" && !race) setPanel("Races")
      if (k === "h" && !parked) honk()
      if (k === "m" && !race) setPanel("City map")
      if (k === "c") game.current?.chase.next()
      if (k === "r") game.current?.rescue()
      if (k === "escape") {
        e.preventDefault()
        setPanel("Paused")
      }
    }
    const clear = () => held.clear()
    // A mouse click leaves its button focused, and Space would press it again instead of pulling the handbrake.
    const drop = (e) => { if (playing && !garage && e.detail) e.target.closest?.("button")?.blur() }
    window.addEventListener("click", drop, true)
    window.addEventListener("keydown", key)
    window.addEventListener("keyup", key)
    window.addEventListener("blur", clear)
    return () => {
      window.removeEventListener("click", drop, true)
      window.removeEventListener("keydown", key)
      window.removeEventListener("keyup", key)
      window.removeEventListener("blur", clear)
    }
  }, [playing, panel, near, garage, race, parked, changeMode])

  // The keys are shown for a while whenever they change, then get out of the way.
  const [guide, setGuide] = useState(true)
  const way = race ? "Race" : vessel ? "Steer" : parked ? "Walk" : "Drive"
  useEffect(() => {
    if (!playing || garage || !ready) return
    setGuide(true)
    const id = setTimeout(() => setGuide(false), 14000)
    return () => clearTimeout(id)
  }, [playing, garage, ready, way])

  const tune = (next) => {
    setFeel(next)
    saveFeel(next)
  }
  const toggle = (
    <button onClick={() => setSound(!sound)} aria-pressed={sound}>
      {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}Sound {sound ? "on" : "off"}
    </button>
  )
  const hold = (key) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      keys.current.add(key)
    },
    onLostPointerCapture: () => keys.current.delete(key),
    onContextMenu: (e) => e.preventDefault(),
  })
  const ride = RIDES[driver.ride]
  return (
    <main className={"island " + (garage ? "garage" : playing ? "driving" : "title") + (ready ? " ready" : "")}>
      <ErrorBoundary key={level + attempt} fallback={<div className="world" />} onError={(error) => {
        leave()
        setReady(false)
        setProblemDetail(error.message === "webgl-disabled" ? error.cause : error.message || String(error))
        setProblem(graphicsHelp[error.message] || "The city couldn’t finish loading. Try again with lower graphics settings.")
      }}>
        <div
          className="world"
          onPointerDown={garage || playing ? (e) => e.currentTarget.setPointerCapture(e.pointerId) : undefined}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return
            if (garage) turntable.current += e.movementX * 0.012
            else game.current?.chase.glance(e.movementX * 0.006 * feel.look, e.movementY * 0.004 * feel.look)
          }}
        >
          <DriveWorld
            {...{ playing, garage, vessel, parked, car, keys, found, done, open, near, setNear, turntable, level, feel, goal, game, board, race }}
            shoreCar={vessel ? landCar.current : null}
            driver={you}
            paused={!!panel}
            collect={award}
            arrive={() => setGoal(null)}
            onLoad={progress}
            onFrame={frame}
          />
        </div>
      </ErrorBoundary>
      {!ready && !problem && (
        <div className="loader" role="progressbar" aria-label="Loading the city" aria-valuemin={0} aria-valuemax={100} ref={loader}>
          <span>Opening the city</span>
          <i />
        </div>
      )}
      {garage && (
        <div className="spec">
          <h2>{driver.ride}</h2>
          <p>{CLASSES[ride.body]} · {driver.outfit}</p>
          <dl>
            {STATS.map(([name, of, words]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd style={{ "--share": rank(of, ride) }}>{words ? words(ride) : ["Fair", "Good", "Great", "Best"][Math.min(3, Math.floor((rank(of, ride) - 0.34) / 0.2))]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {garage ? (
        <section className="selection">
          <h1>Choose driver</h1>
          <div className="roster">
            {drivers.map((d) => (
              <button
                key={d.name}
                aria-pressed={driver === d}
                onClick={() => {
                  turntable.current = 0
                  setDriver(d)
                }}
              >
                <i style={{ background: d.color }} />
                <span>
                  {d.name}
                  <small>{d.ride}</small>
                </span>
              </button>
            ))}
          </div>
          <label className="player-name">
            Your name
            <input
              value={playerName}
              maxLength={16}
              placeholder={driver.name}
              autoComplete="nickname"
              onChange={(e) => setPlayerName(cleanName(e.target.value))}
            />
          </label>
          <div className="name-ideas" role="group" aria-label="Name ideas">
            {NAME_IDEAS.map((n) => (
              <button key={n} aria-pressed={playerName === n} onClick={() => setPlayerName(n)}>
                {n}
              </button>
            ))}
          </div>
          <div className="actions">
            <button
              className="go"
              onClick={() => {
                beep(392)
                setGarage(false)
                if (playing) return // only the driver changed: keep your place
                setRace(null)
                setVessel(null)
                setPlaying(true)
                setParked(null)
                car.current = start()
                setNear(null)
              }}
            >
              Enter world →
            </button>
            <button className="back" onClick={() => setGarage(false)}>
              Back
            </button>
            {textLink}
          </div>
        </section>
      ) : problem ? (
        <Title problem={problem}>
          <button className="go" onClick={() => {
            setProblem("")
            setLevel("low")
            setAttempt((n) => n + 1)
          }}>{level === "low" ? "Retry 3D" : "Retry on Low"}</button>
          {textLink}
          {problemDetail && <details className="graphics-details"><summary>Technical details</summary><code>{problemDetail}</code></details>}
        </Title>
      ) : !playing ? (
        <Title>
          <button
            className="go"
            onClick={() => {
              beep(392)
              turntable.current = 0
              setGarage(true)
            }}
          >
            <Play size={20} fill="currentColor" />
            Choose driver
          </button>
          {textLink}
          {toggle}
        </Title>
      ) : (
        <>
          <div className="hud" data-racing={race ? true : undefined}>
            <strong aria-live="polite">
              <Star size={16} fill="currentColor" />
              {starCount}/{stars.length} <span>{xp} XP</span>
            </strong>
            {textLink}
            <button className="hud-free" onClick={changeMode}>{vessel ? "Dock & walk" : parked ? "Car" : "Walk"}</button>
            <button className="hud-free" aria-label="Races" onClick={() => setPanel("Races")}>
              <Flag size={18} />
            </button>
            <button aria-label="Horn" onClick={honk} disabled={!!parked}>
              <Megaphone size={18} />
            </button>
            <button aria-label="City map" onClick={() => setPanel("City map")}>
              <Map size={18} />
            </button>
            <button className="hud-extra" aria-label="Achievements" onClick={() => setPanel("Achievements")}>
              <Trophy size={18} />
            </button>
            <button className="hud-extra" onClick={() => setPanel("Leaderboard")}>Top XP</button>
            <button className="hud-music" aria-label="Drive music" title="Playlist" aria-haspopup="dialog" onClick={() => setPanel("Playlist")}>
              <Music2 size={18} />
            </button>
            <button aria-label="Pause" onClick={() => setPanel("Paused")}>
              <Menu size={18} />
            </button>
          </div>
          <WorldHud paint={paint} done={done} race={race} onMap={() => setPanel("City map")} onDrift={slide} />
          {near === harbor && parked ? (
            <div className="visit dock-walking">
              <span role="status">On foot · WASD to walk · F to return to car</span>
              <button onClick={() => setPanel(harbor.name)}>Open marina</button>
            </div>
          ) : near === harbor && !vessel ? (
            <div className="visit" role="group" aria-label="Marina boarding">
              {["boat", "jet ski"].map((kind) => <button key={kind} onClick={() => board(kind)}>Board {kind}</button>)}
            </div>
          ) : near && (
            <div className="visit">
              <button onClick={() => open(near)}>
                Visit {near.name} <kbd>E</kbd>
              </button>
            </div>
          )}
          <div className="pad">
            {[[ArrowLeft, "a", "Turn left"], [ArrowRight, "d", "Turn right"]].map(([Icon, key, name]) => (
              <button key={key} aria-label={name} {...hold(key)}><Icon size={26} /></button>
            ))}
            {!parked && !vessel && <button className="extra drift-key" {...hold("space")}>Drift</button>}
            {!parked && <button className="extra" aria-label="Nitro" {...hold("shift")}><Zap size={22} fill="currentColor" /></button>}
            {[[ArrowDown, "s", "Reverse"], [ArrowUp, "w", "Accelerate"]].map(([Icon, key, name]) => (
              <button key={key} aria-label={name} {...hold(key)}><Icon size={26} /></button>
            ))}
          </div>
        </>
      )}
      {news && <p className="news" role="status" key={news}>{news}</p>}
      <div className="guide" hidden={garage || !playing || !guide || !ready}>
        {[
          ["W A S D", race ? "Drive" : way],
          ...(parked ? [["Shift", "Run"]] : [...(vessel ? [] : [["Space", "Drift"]]), ["Shift", vessel ? "Full throttle" : "Nitro"]]),
          ...(race ? [["R", "Last checkpoint"]] : [["F", vessel ? "Dock" : parked ? "Return" : "Walk"], ["G", "Races"]]),
          ["C", "Camera"],
          ...(race ? [] : [["M", "Map"], ["H", "Horn"]]),
          ["Esc", "Menu"],
        ].map(([keys_, does]) => (
          <span key={does}>
            {keys_.split(" ").map((k) => <kbd key={k}>{k}</kbd>)} {does}
          </span>
        ))}
      </div>
      <dialog data-stop={panel} ref={dialog} aria-label={panel} onCancel={close}>
        <button className="dismiss" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        <h2>{panel}</h2>
        <WorldSocial active={playing && !garage} panel={panel} name={you.name} xp={xp} found={found} records={records} />
        {["Coffee shop", "Achievements", "Leaderboard"].includes(panel) ? (
          null
        ) : panel === "Marina" ? (
          <>
            <p>Free rentals. Steer with WASD or the arrow controls. Use Dock & walk (F) to step ashore. Your car stays where you parked it.</p>
            {["boat", "jet ski"].map((kind) => <button key={kind} onClick={() => board(kind)}>Board {kind} →</button>)}
          </>
        ) : panel === "Races" ? (
          <Races records={records.races} onStart={enter} />
        ) : panel === "Race result" && outcome ? (
          <RaceResult outcome={outcome} onAgain={() => enter(outcome.id)} onOther={() => { setRace(null); setPanel("Races") }} onLeave={close} />
        ) : panel === "Paused" ? (
          <>
            <button className="go" onClick={() => setPanel("")}>Resume</button>
            {race && (
              <div className="menu">
                <button onClick={() => enter(race.id)}>Restart race</button>
                <button onClick={() => { setRace(null); setPanel("") }}>Leave race</button>
              </div>
            )}
            <h3 id="sensitivity"><SlidersHorizontal size={16} /> Sensitivity</h3>
            <div className="sliders" role="group" aria-labelledby="sensitivity">
              {[["steer", "Steering"], ["look", "Camera"]].map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="range"
                    min={RANGE[0] * 100}
                    max={RANGE[1] * 100}
                    step={10}
                    value={Math.round(feel[key] * 100)}
                    aria-valuetext={`${Math.round(feel[key] * 100)}%`}
                    onChange={(e) => tune({ ...feel, [key]: e.target.value / 100 })}
                  />
                  <output>{Math.round(feel[key] * 100)}%</output>
                </label>
              ))}
              {(feel.steer !== 1 || feel.look !== 1) && <button onClick={() => tune(FEEL)}>Back to normal</button>}
            </div>
            <h3 id="time-of-day"><Sun size={16} /> Time of day</h3>
            <div className="switch" role="group" aria-labelledby="time-of-day">
              {Object.entries(HOURS).map(([name, hour]) => <button key={name} onClick={() => { game.current?.setHour(hour); setPanel("") }}>{name}</button>)}
            </div>
            <h3 id="weather"><CloudRain size={16} /> Weather</h3>
            <div className="switch" role="group" aria-labelledby="weather">
              {[["Clear", false], ["Rain", true]].map(([name, on]) => <button key={name} onClick={() => { game.current?.setRain(on); setPanel("") }}>{name}</button>)}
            </div>
            <h3 id="graphics"><Camera size={16} /> Graphics</h3>
            <div className="switch" role="group" aria-labelledby="graphics">
              {["auto", ...LEVELS].map((l) => (
                <button key={l} aria-pressed={level === l} onClick={() => { saveLevel(l === "auto" ? null : l); setLevel(l); setPanel("") }}>
                  {l[0].toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
            <div className="menu">
              <button onClick={() => setPanel("Races")}>Races</button>
              <PlaylistButton />
              <button onClick={() => setPanel("Achievements")}>Achievements</button>
              <button onClick={() => setPanel("Leaderboard")}>Top XP</button>
              {toggle}
              <button
                onClick={() => {
                  setPanel("")
                  setRace(null)
                  turntable.current = 0
                  setGarage(true)
                }}
              >
                Change driver
              </button>
              <button
                onClick={() => {
                  setRace(null)
                  setParked(null)
                  setVessel(null)
                  car.current = start()
                  setPanel("")
                }}
              >
                Reset car
              </button>
              <button onClick={() => { game.current?.rescue(); setPanel("") }}>{race ? "Last checkpoint" : "Back on the road"}</button>
              <button onClick={() => { game.current?.chase.next(); setPanel("") }}>Change camera</button>
              <button onClick={leave}>Title screen</button>
            </div>
            <p className="keys">
              <kbd>R</kbd> puts the car back on the road, <kbd>C</kbd> changes the camera, and dragging looks around. A gamepad works too.
            </p>
            {textLink}
          </>
        ) : panel === "City map" ? (
          <>
            <p>
              {completed}/{stops.length} challenges · {xp}/{maxXP} XP.{" "}
              {xp === maxXP
                ? "City complete. You found every star and finished every challenge."
                : "Each challenge earns 50 XP. Stars and location stamps earn 10 XP each."}
            </p>
            <WorldMap found={found} here={car.current} goal={goal} onTravel={travel} onGuide={guideTo} />
          </>
        ) : current && !current.question ? (
          <Discovery stop={current} found={found} award={award} />
        ) : (
          current && (
            <>
              <Mission key={panel} stop={current} done={found.includes(panel)} award={award} />
              <Details name={panel} beep={beep} />
            </>
          )
        )}
      </dialog>
    </main>
  )
}
