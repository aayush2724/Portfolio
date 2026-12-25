import { useEffect, useRef, useState } from "react"
import { CarFront, Check, MessageCircle, Star, Terminal, X } from "lucide-react"
import Radar from "./Radar"
import { useScene } from "../context/useScene"
import { ASSISTANT_STATE_EVENT, closeAssistant, openAssistant } from "../lib/assistantEvents"
import { getCaseStudyById } from "../data/caseStudies"
import { getPost } from "../data/posts"
import { PLACES, SECTIONS } from "../data/places"

const quests = [
  ["hq", "Look at the city map", 50],
  ["projects", "Open a case study", 100],
  ["skills", "Filter projects by skill", 100],
  ["stats", "Visit the heatmaps", 50],
  ["now", "Open a blog post", 100],
  ["achievements", "Visit the museum", 50],
]
const storageKey = "aayush-text-progress"
const MOST = 450
const SHORTCUT = /Mac|iP(hone|ad|od)/.test(navigator.platform) ? "⌘ K" : "Ctrl K"

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Number.isFinite(saved?.xp) && saved.xp >= 0 && Array.isArray(saved.tasks)) return saved
  } catch {
    // Progress can still be earned when storage is unavailable.
  }
  return { tasks: [], xp: 0 }
}

/** The game's corner of the screen: the radar, the level, the way to the city, the shell and the assistant. Phones have the assistant's own round button instead. */
export default function QuestDock({ route }) {
  const home = route.name === "home"
  const scene = useScene(home)
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    const on = (e) => setAsking(Boolean(e.detail?.open))
    window.addEventListener(ASSISTANT_STATE_EVENT, on)
    return () => window.removeEventListener(ASSISTANT_STATE_EVENT, on)
  }, [])
  const [progress, setProgress] = useState(load)
  const panel = useRef(null)
  const xp = progress.xp
  const level = [100, 200, 320, MOST].filter((threshold) => xp >= threshold).length

  function earn(id) {
    const reward = quests.find(([key]) => key === id)[2]
    setProgress((prev) =>
      prev.tasks.includes(id)
        ? prev
        : {
            tasks: [...prev.tasks, id],
            xp: Math.min(MOST, prev.xp + reward),
          },
    )
  }

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress))
    } catch {
      // Keep the current visit playable.
    }
  }, [progress])

  useEffect(() => {
    if (route.name === "work" && getCaseStudyById(route.id)) earn("projects")
    if (route.name === "blog" && getPost(route.id)) earn("now")
    if (route.name !== "home" || !["hq", "stats", "achievements"].includes(scene)) return
    const timer = setTimeout(() => earn(scene), 700)
    return () => clearTimeout(timer)
  }, [route, scene])

  useEffect(() => {
    const filter = (event) => {
      if (event.detail?.skills?.length || event.detail?.skill) earn("skills")
    }
    window.addEventListener("filter-projects", filter)
    return () => window.removeEventListener("filter-projects", filter)
  }, [])

  return (
    <>
    {/* Where you are, as the game says it when you drive into a new part of town. */}
    {home && PLACES[scene] && (
      <p key={scene} className="whereabouts" aria-hidden="true">
        {PLACES[scene].place}
        <small>{SECTIONS.find((s) => s.id === scene).label}</small>
      </p>
    )}
    <aside aria-label="Portfolio game" className="gamebar" data-home={home}>
      {home && <Radar />}
      <div className="gamebar-row">
        <button type="button" onClick={() => panel.current.showModal()}>
          <Star size={16} strokeWidth={1.75} fill="currentColor" />
          <span aria-live="polite">
            Level {level} · {xp} XP
          </span>
        </button>
        <a href="/#world">
          <CarFront size={16} strokeWidth={1.75} /> 3D city
        </a>
        <button type="button" className="wide" title="Open the shell" onClick={() => window.dispatchEvent(new CustomEvent("open-shell"))}>
          <Terminal size={16} strokeWidth={1.75} /> Shell <kbd className="kbd">{SHORTCUT}</kbd>
        </button>
        <button
          type="button"
          className="wide"
          onClick={() => (asking ? closeAssistant() : openAssistant())}
          aria-expanded={asking}
          aria-controls="portfolio-assistant"
          aria-label={asking ? "Close the portfolio assistant" : "Open the portfolio assistant"}
        >
          <MessageCircle size={16} strokeWidth={1.75} /> {asking ? "Close" : "Ask AI"}
        </button>
      </div>
      <dialog ref={panel} data-lenis-prevent="" aria-labelledby="quest-title" className="sheet">
        <div className="sheet-top">
          <h2 id="quest-title">Quest log</h2>
          <button type="button" className="btn icon" aria-label="Close" onClick={() => panel.current.close()}>
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        <div className="quest-bar" style={{ "--share": (xp / MOST) * 100 + "%" }} />
        <p className="muted">
          Level {level} · {xp} of {MOST} XP
        </p>
        <div className="quests">
          {quests.map(([id, title, reward]) => (
            <a key={id} href={"/#" + id} onClick={() => panel.current.close()}>
              {title}
              {progress.tasks.includes(id) ? <Check aria-label="Completed" size={18} strokeWidth={2} /> : <span>{reward} XP</span>}
            </a>
          ))}
        </div>
        <button type="button" className="btn" onClick={() => setProgress({ xp: 0, tasks: [] })}>
          Start over
        </button>
      </dialog>
    </aside>
    </>
  )
}
