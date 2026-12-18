import { useEffect, useRef, useState } from "react"
import { Check, Gamepad2, Trophy } from "lucide-react"
import { getCaseStudyById } from "../data/caseStudies"
import { getPost } from "../data/posts"
import "./portfolio-game.css"
import { useScene } from "./Dock"

const quests = [
  ["hq", "Explore HQ", 50],
  ["projects", "Open a case study", 100],
  ["skills", "Filter projects by skill", 100],
  ["stats", "Visit the heatmaps", 50],
  ["now", "Open a blog post", 100],
  ["achievements", "Visit the trophy shelf", 50],
]
const storageKey = "aayush-text-progress"

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Number.isFinite(saved?.xp) && saved.xp >= 0 && Array.isArray(saved.tasks)) return saved
  } catch {
    // Progress can still be earned when storage is unavailable.
  }
  return { tasks: [], xp: 0 }
}

export default function QuestDock({ route }) {
  const scene = useScene(route.name === "home")
  const [progress, setProgress] = useState(load)
  const panel = useRef(null)
  const [atTop, setAtTop] = useState(() => window.scrollY < 80)
  useEffect(() => {
    const update = () => setAtTop(window.scrollY < 80)
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])
  const xp = progress.xp
  const level = [100, 200, 320, 450].filter((threshold) => xp >= threshold).length

  function earn(id) {
    const reward = quests.find(([key]) => key === id)[2]
    setProgress((prev) =>
      prev.tasks.includes(id)
        ? prev
        : {
            tasks: [...prev.tasks, id],
            xp: Math.min(450, prev.xp + reward),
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
    if (route.name === "blog" && getPost(route.slug)) earn("now")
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
    <aside
      aria-label="Portfolio game"
      data-intro={route.name === "home" && atTop ? "" : undefined}
      className="quest-dock fixed bottom-5 left-3 z-40 md:max-lg:bottom-20 flex items-center rounded-full  font-mono text-[11px] uppercase tracking-wider font-bold sm:left-5"
    >
      <button
        type="button"
        onClick={() => panel.current.showModal()}
        className="flex items-center gap-2 rounded-l-full px-3 py-2 hover:bg-white/30"
      >
        <Trophy size={16} className="text-[var(--accent)] max-[370px]:hidden" />
        <span className="grid gap-1 text-left">
          <span aria-live="polite">
            LVL 0{level} · {xp} XP
          </span>
          <span className="h-1 overflow-hidden rounded-full bg-black/20">
            <span
              className="block h-full bg-[var(--accent)] transition-all"
              style={{ width: (xp / 450) * 100 + "%" }}
            />
          </span>
        </span>
      </button>
      <a
        href="#world"
        onClick={(e) => {
          e.preventDefault()
          window.location.hash = "world"
        }}
        className="flex items-center gap-2 max-[370px]:px-2 border-l border-current px-3 py-2 hover:text-[var(--accent)]"
      >
        <Gamepad2 size={17} className="max-[370px]:hidden" /> 3D world
      </a>
      <dialog
        ref={panel}
        data-lenis-prevent=""
        aria-labelledby="quest-title"
        className="m-auto w-[min(92vw,400px)] rounded-2xl p-5 backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between">
          <h2 id="quest-title" className="font-display text-2xl font-bold">
            Quest log
          </h2>
          <button onClick={() => panel.current.close()} className="p-2 hover:text-[var(--accent)]">
            Close ×
          </button>
        </div>
        <p className="my-4 text-[var(--accent)]">
          Level 0{level} · {xp} / 450 XP
        </p>
        {quests.map(([id, title, reward]) => (
          <a
            key={id}
            href={"#" + id}
            onClick={() => panel.current.close()}
            className="flex items-center justify-between border-t border-black/20 py-4 text-sm normal-case tracking-normal hover:text-[var(--accent)]"
          >
            {title}
            {progress.tasks.includes(id) ? (
              <Check aria-label="Completed" size={18} className="text-[var(--accent)]" />
            ) : (
              <span>+{reward} XP</span>
            )}
          </a>
        ))}
        <button className="mt-4 hover:text-[var(--accent)]" onClick={() => setProgress({ xp: 0, tasks: [] })}>
          Reset text XP
        </button>
      </dialog>
    </aside>
  )
}
