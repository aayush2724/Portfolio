import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Canvas } from "@react-three/fiber"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Map,
  Megaphone,
  Menu,
  Play,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import WorldSocial from "./WorldSocial"
import DriveWorld from "../three/DriveWorld"
import { cleanName, ding, engine, horn, jingle, noise, tone } from "../three/sfx"
import {
  stops,
  stars,
  drivers,
  score,
  canMove,
  start,
  arrival,
  lots,
  destinations,
  extras,
  maxXP,
  pointsOfInterest,
  services,
  harbor,
  worldBounds,
} from "../three/drive"
import { caseStudies } from "../data/caseStudies"
import { achievements } from "../data/storyData"
import { MILESTONES } from "../data/milestones"
import { LEETCODE_SOLVED, LEETCODE_SPLIT, LEETCODE_CALENDAR } from "../data/stats"
import { MD_CTX, renderMarkdown } from "./GithubReadme"

import { POSTS, NOW } from "../data/posts"
import ActivityHeatmap from "./ActivityHeatmap"
import { useCodingStats } from "../context/useCodingStats"
import ErrorBoundary from "./ErrorBoundary"
import "./island.css"

const controls = { ArrowLeft: "a", ArrowUp: "w", ArrowRight: "d", ArrowDown: "s" }
// Side lots beyond the last post only offer a stamp, so they are not counted.
const placesWithContent = destinations.filter((s) => s.question || s.project || POSTS[s.index]).length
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
        {found.includes(stop.name) ? "✓ Stamp collected · 10 XP" : "Collect stamp · +10 XP"}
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
        <a href="/resume.pdf">Read my résumé ↗</a>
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
        {stop.place} · {done ? "✓ 50 XP earned" : "50 XP"}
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
export default function Island({ visit, saveVisit }) {
  const [vessel, setVessel] = useState(visit?.vessel ?? null)
  const [garage, setGarage] = useState(false)
  const [driver, setDriver] = useState(visit?.driver ?? drivers[0])
  const [parked, setParked] = useState(visit?.parked ?? null)

  const [playing, setPlaying] = useState(visit?.playing ?? false)
  const [sound, setSound] = useState(visit?.sound ?? true)
  const [playerName, setPlayerName] = useState(loadName)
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
    play(jingle)
    setFound((list) => (list.includes(id) ? list : [...list, id]))
  }
  const landCar = useRef(visit?.landCar ?? null)
  const pointer = useRef()
  const turntable = useRef(0)
  const [near, setNear] = useState()
  const keys = useRef(new Set()),
    car = useRef(visit ? (!visit.vessel && visit.car.z > worldBounds.front ? arrival(harbor) : { ...visit.car }) : start()),
    audio = useRef(),
    dialog = useRef()
  const textLink = (
    <a
      className="py-1"
      href="#hero"
      onClick={() => saveVisit({ playing, driver, parked, vessel, landCar: landCar.current, sound, car: { ...car.current, speed: 0 } })}
    >
      <BookOpen size={18} />
      Text version
    </a>
  )

  function play(sfx) {
    if (!sound || !window.AudioContext) return
    const ctx = (audio.current ??= new AudioContext())
    if (ctx.state === "suspended") ctx.resume().catch(() => {}) // rejects if the city closes first
    sfx(ctx)
  }
  const beep = (hz) => play((ctx) => tone(ctx, hz))
  const playRef = useRef(play)
  playRef.current = play

  // Arrival chime whenever a new stop comes into range.
  useEffect(() => {
    if (playing && near) playRef.current(ding)
  }, [playing, near])

  // Engine while driving, footsteps while walking, a screech when braking hard.
  const live = playing && sound && !garage && !panel
  useEffect(() => {
    if (!live || !window.AudioContext) return
    const ctx = (audio.current ??= new AudioContext())
    if (ctx.state === "suspended") ctx.resume().catch(() => {}) // rejects if the city closes first
    const motor = parked ? null : engine(ctx)
    let frame, last = performance.now(), step = 0, skid = 0
    const loop = (now) => {
      const dt = (now - last) / 1000
      last = now
      const speed = car.current.speed
      if (motor) {
        motor.set(speed / 18, keys.current.has("w") || keys.current.has("s"))
        skid -= dt
        if (keys.current.has("s") && speed > 9 && skid <= 0) {
          noise(ctx, { dur: 0.35, vol: 0.06, hz: 2600, q: 6 })
          skid = 0.5
        }
      } else if (Math.abs(speed) > 0.5 && (step -= dt) <= 0) {
        noise(ctx, { dur: 0.06, vol: 0.18, hz: 500 })
        step = 0.34
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      motor?.stop()
    }
  }, [live, parked])
  function board(kind) {
    if (!["boat", "jet ski"].includes(kind)) return
    keys.current.clear()
    landCar.current = { ...(parked || car.current), speed: 0 }
    setVessel(kind)
    setParked(null)
    car.current = { x: harbor.x, z: 174, angle: Math.PI, speed: 0 }
    setNear(null)
    setPanel("")
  }
  function travel(stop) {
    setVessel(null)
    car.current = arrival(stop)
    setParked(null)
    setNear(stop)
    setPanel("")
  }
  const changeMode = useCallback(() => {
    const c = car.current
    if (vessel) {
      keys.current.clear()
      const parkedCar = landCar.current || { ...arrival(harbor), x: harbor.x + 4 }
      car.current = arrival(harbor)
      if (Math.hypot(car.current.x - parkedCar.x, car.current.z - parkedCar.z) < 3)
        car.current.x += parkedCar.x >= car.current.x ? -3 : 3
      setParked(parkedCar)
      setVessel(null)
      setNear(harbor)
      return
    }
    if (parked) {
      car.current = { ...parked }
      setParked(null)
    } else {
      setParked({ ...c, speed: 0 })
      const [x, z] = [
        [1.55, 0],
        [-1.55, 0],
        [0, 1.8],
        [0, -1.8],
      ]
        .map(([dx, dz]) => [c.x + dx, c.z + dz])
        .find(([x, z]) => canMove(x, z)) || [c.x, c.z]
      car.current = { ...c, x, z, speed: 0 }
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
  useEffect(
    () => () => {
      audio.current?.close()
    },
    [],
  )
  useEffect(() => {
    if (panel) {
      keys.current.clear()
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
      if (panel || garage || e.repeat) return
      if (["a", "w", "s", "d"].includes(k)) {
        e.preventDefault()
        held.add(k)
      }
      if (k === "e" && near) setPanel(near.name)
      if (k === "f") changeMode()
      if (k === "h") playRef.current(horn)
      if (k === "m") setPanel("City map")
      if (k === "escape") {
        e.preventDefault()
        setPanel("Paused")
      }
    }
    const clear = () => held.clear()
    window.addEventListener("keydown", key)
    window.addEventListener("keyup", key)
    window.addEventListener("blur", clear)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("keyup", key)
      window.removeEventListener("blur", clear)
    }
  }, [playing, panel, near, garage, changeMode])
  const toggle = (
    <button onClick={() => setSound(!sound)} aria-pressed={sound}>
      {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}Sound {sound ? "on" : "off"}
    </button>
  )
  return (
    <main className={"island " + (garage ? "garage" : playing ? "driving" : "")}>
      <div className="sky" aria-hidden="true">
        {Array.from({ length: 54 }, (_, i) => (
          <span
            key={i}
            style={{
              left: ((i * 73) % 101) + "%",
              top: ((i * i * 13) % 103) + "%",
              fontSize: 8 + (i % 5) * 4,
            }}
          >
            {i % 4 ? "·" : "✦"}
          </span>
        ))}
      </div>
      <ErrorBoundary fallback={<div className="no-game">3D is unavailable. {textLink}</div>}>
        <div
          className="world"
          onPointerDown={garage ? (event) => event.currentTarget.setPointerCapture(event.pointerId) : undefined}
          onPointerMove={garage ? (event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              turntable.current += event.movementX * 0.012
            }
          } : undefined}
        >
          <Canvas
            camera={{ fov: 55, near: 0.12, far: 540 }}
            shadows
            flat
            dpr={[1, 1.5]}
            gl={{ antialias: true }}
            fallback={textLink}
          >
            <DriveWorld
              {...{ playing, garage, vessel, parked, car, keys, found, open, near, setNear, pointer, turntable, board }}
              shoreCar={vessel ? landCar.current : null}
              driver={you}
              paused={!!panel}
              collect={award}
            />
          </Canvas>
        </div>
      </ErrorBoundary>
      {garage ? (
        <section className="splash selection">
          <div className="eyebrow">✦ Choose your driver ✦</div>
          <h1 style={{ color: driver.color }}>{you.name}</h1>
          <h2>{driver.ride}</h2>
          <p>
            {driver.outfit} · Driver {drivers.indexOf(driver) + 1} of {drivers.length}
          </p>
          <div className="roster">
            {drivers.map((d) => (
              <button
                key={d.name}
                aria-pressed={driver === d}
                style={{ background: d.color }}
                onClick={() => {
                  turntable.current = 0
                  setDriver(d)
                }}
              >
                {d.name}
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
          <div className="turn-controls">
            <button aria-label="Rotate driver left" onClick={() => { turntable.current -= Math.PI / 4 }}>
              <ArrowLeft size={17} />
            </button>
            Drag to rotate
            <button aria-label="Rotate driver right" onClick={() => { turntable.current += Math.PI / 4 }}>
              <ArrowRight size={17} />
            </button>
          </div>
          <button
            className="go"
            onClick={() => {
              beep(392)
              setGarage(false)
              if (playing) return // only the driver changed: keep your place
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
        </section>
      ) : !playing ? (
        <section className="splash">
          <h1>
            Aayush <span>Kumar</span>
          </h1>
          <h2>Backend & AI Engineer</h2>
          <p>Drive from the city to the shore. Discover my work, stories and skills at {placesWithContent} locations.</p>
          <button
            className="go"
            onClick={() => {
              beep(392)
              turntable.current = 0
              setGarage(true)
            }}
          >
            <Play size={24} fill="currentColor" />
            Choose driver
          </button>
          <div className="options">
            {toggle}
            {textLink}
          </div>
        </section>
      ) : (
        <>
          <div className="hud">
            <strong aria-live="polite">
              <Star size={18} fill="#ffbb20" />
              <span className="hud-name">{you.name} ·</span> {starCount}/{stars.length} · {xp} XP
            </strong>
            {textLink}
            <button onClick={changeMode}>{vessel ? "Dock & walk" : parked ? "Car" : "Walk"}</button>
            <button aria-label="Horn" onClick={() => play(horn)} disabled={!sound || !!parked}>
              <Megaphone size={19} />
            </button>
            <button aria-label="City map" onClick={() => setPanel("City map")}>
              <Map size={19} aria-label="Map" />
            </button>
            <button className="hud-extra" aria-label="Achievements" onClick={() => setPanel("Achievements")}>🏆</button>
            <button className="hud-extra" onClick={() => setPanel("Leaderboard")}>Top XP</button>
            <button aria-label="Pause" onClick={() => setPanel("Paused")}>
              <Menu />
            </button>
          </div>
          <button className="radar" aria-label="Open street map" onClick={() => setPanel("City map")}>
            <svg viewBox="-140 -140 280 456" aria-hidden="true">
              <rect x="-140" y="-140" width="280" height="456" fill="#35576c" />
              <rect x="-139" y="-139" width="278" height="269" fill="#343248" />
              <rect x="-140" y="130" width="280" height="17" fill="#ffcf85" />
              {lots.map((l) => (
                <rect
                  key={l.i}
                  x={l.x - 13}
                  y={l.z - 13}
                  width="26"
                  height="26"
                  rx="3"
                  fill={l.kind === "Pond" ? "#41bfd0" : "#778677"}
                />
              ))}
              {[...destinations, ...services].map((s) => (
                <circle
                  key={s.name}
                  cx={s.x}
                  cy={s.z + 4}
                  r={s.question ? 5 : 2.5}
                  stroke="#fff"
                  strokeWidth="2"
                  fill={found.includes(s.name) ? "#5ef6ac" : s.color}
                />
              ))}
              {stars.map(
                ([x, z], i) => !found.includes(i) && <circle key={i} cx={x} cy={z} r={3.5} fill="#ffe147" />,
              )}
              {pointsOfInterest.map((point) => (
                <g key={point.name}>
                  <circle cx={point.x} cy={point.z} r="4" fill={point.color} stroke="white" strokeWidth="1.5" />
                  <text x={point.x} y={point.z - 5} textAnchor="middle" fill="white" fontSize="5">{point.name}</text>
                </g>
              ))}
              <path ref={pointer} d="M0 -11 L8 8 L0 5 L-8 8Z" stroke="#24162f" strokeWidth={2} fill="white" />
            </svg>
          </button>
          {near === harbor && parked ? (
            <div className="visit dock-walking">
              <span role="status">On foot · WASD to walk · F to return to car</span>
              <button onClick={() => setPanel(harbor.name)}>Open marina</button>
            </div>
          ) : near === harbor && !vessel ? (
            <div className="visit marina-boarding" role="group" aria-label="Marina boarding">
              {["boat", "jet ski"].map((kind) => <button key={kind} onClick={() => board(kind)}>Board {kind}</button>)}
            </div>
          ) : near && (
            <button className="visit" onClick={() => open(near)}>
              Visit {near.name} <kbd>E</kbd>
            </button>
          )}
          <div className="pad">
            {[ArrowLeft, ArrowRight, ArrowDown, ArrowUp].map((Icon, i) => {
              const key = "adsw"[i]
              return (
                <button
                  key={key}
                  aria-label={["Turn left", "Turn right", "Reverse", "Accelerate"][i]}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    keys.current.add(key)
                  }}
                  onLostPointerCapture={() => keys.current.delete(key)}
                >
                  <Icon size={27} />
                </button>
              )
            })}
          </div>
        </>
      )}
      <div className="guide" hidden={garage || !playing}>
        <span>
          <kbd>W</kbd>
          <kbd>A</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> {vessel || (parked ? "Walk" : "Drive")}
        </span>
        <span>
          <kbd>F</kbd> {vessel ? "Dock" : parked ? "Return" : "Walk"}
        </span>
        <span>
          <kbd>E</kbd> Interact
        </span>
        <span>
          <kbd>M</kbd> Map
        </span>
        <span>
          <kbd>H</kbd> Horn
        </span>
        <span>
          <kbd>Esc</kbd> Menu
        </span>
      </div>
      <dialog data-stop={panel} ref={dialog} aria-label={panel} onCancel={() => setPanel("")}>
        <button className="dismiss" aria-label="Close" onClick={() => setPanel("")}>
          <X />
        </button>
        <h2>{panel}</h2>
        <WorldSocial active={playing && !garage} panel={panel} name={you.name} xp={xp} found={found} />
        {["Coffee shop", "Achievements", "Leaderboard"].includes(panel) ? (
          null
        ) : panel === "Marina" ? (
          <>
            <p>Free rentals. Steer with WASD or the arrow controls. Use Dock & walk (F) to step ashore. Your car stays where you parked it.</p>
            {["boat", "jet ski"].map((kind) => <button key={kind} onClick={() => board(kind)}>Board {kind} →</button>)}
          </>
        ) : panel === "Paused" ? (
          <>
            <button onClick={() => setPanel("")}>Resume</button>
            <button onClick={() => setPanel("Achievements")}>Achievements</button>
            <button onClick={() => setPanel("Leaderboard")}>Top XP</button>
            {toggle}
            <button
              onClick={() => {
                setPanel("")
                turntable.current = 0
                setGarage(true)
              }}
            >
              Change driver
            </button>
            <button
              onClick={() => {
                setParked(null)
                setVessel(null)
                car.current = start()
                setPanel("")
              }}
            >
              Reset car
            </button>
            <button
              onClick={() => {
                setPlaying(false)
                setPanel("")
              }}
            >
              Title screen
            </button>
            {textLink}
          </>
        ) : panel === "City map" ? (
          <>
            <p>
              {completed}/{stops.length} challenges · {xp}/{maxXP} XP
            </p>
            <p>
              {xp === maxXP
                ? "City complete! You found every star and finished every challenge."
                : "Choose a destination. Each challenge earns 50 XP. Stars and location stamps earn 10 XP each."}
            </p>
            <div className="stops">
              {services.map((s) => <button key={s.name} onClick={() => travel(s)}>{s.place}</button>)}
              {stops.map((s) => (
                <button key={s.name} style={{ borderTopColor: s.color }} onClick={() => travel(s)}>
                  <span>
                    {found.includes(s.name) ? "✓ " : ""}
                    {s.name}
                    <small>{s.place}</small>
                  </span>
                </button>
              ))}
            </div>
            <details>
              <summary>
                Studios & reading spots · {extras.filter((s) => found.includes(s.name)).length}/
                {extras.length} stamps
              </summary>
              {extras.map((s) => (
                <button key={s.name} onClick={() => travel(s)}>
                  {found.includes(s.name) ? "✓ " : ""}
                  {s.project ? caseStudies[s.index]?.name : POSTS[s.index]?.title || s.name}
                </button>
              ))}
            </details>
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
