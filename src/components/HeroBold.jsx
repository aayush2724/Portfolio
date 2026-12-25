import { useLayoutEffect } from "react"
import { openAssistant } from "../lib/assistantEvents"
import { ArrowDown, CarFront, MessageCircle, Terminal } from "lucide-react"
import { PlaylistButton } from "./Playlist"
import Shot from "./Shot"
import { Name, useAgo } from "./Title"
import { LEETCODE_SOLVED, REPO_COUNT, HACKATHONS } from "../data/stats"
import { useIstClock } from "../context/useIstClock"
import { useLook } from "../lib/look"

const stats = [
  ["stats", LEETCODE_SOLVED + "+", "Problems solved"],
  ["projects", REPO_COUNT, "Public repos"],
  ["achievements", HACKATHONS + "×", "Hackathon finalist"],
]
// The stack that recurs across the case studies.
const stack = ["Python", "FastAPI", "LangGraph", "PostgreSQL", "Docker"]

/** The title screen of the city, for reading: the same bridge, the same car, the same name. */
export default function HeroBold() {
  // The opening has its own controls. The floating ones take over once it leaves.
  useLayoutEffect(() => {
    const root = document.documentElement
    const hero = document.getElementById("hero")
    root.toggleAttribute("data-intro", hero.getBoundingClientRect().bottom > 0)
    const observer = new IntersectionObserver(([entry]) => root.toggleAttribute("data-intro", entry.isIntersecting))
    observer.observe(hero)
    return () => {
      observer.disconnect()
      root.removeAttribute("data-intro")
    }
  }, [])
  const time = useIstClock()
  const { paint } = useLook()
  return (
    <section id="hero" className="hero" style={{ "--ago": useAgo() }}>
      <Shot name="bridge" large eager film="both">
        {paint && <span className="car-paint" />}
      </Shot>
      <div className="hero-copy">
        <div className="hero-who">
          <img src="/portrait-448.webp" width="448" height="595" alt="Aayush Kumar" />
          <p>
            <b>
              <span className="dot" /> Open to work
            </b>
            <span>Mysore, India · {time} IST</span>
          </p>
        </div>
        <Name />
        <h2>Backend &amp; AI Engineer</h2>
        <p>
          I build APIs and AI tools at HSH Technologies. I study computer science at NIE Mysore and lead our OWASP student chapter.
        </p>
        <div className="ways">
          <a href="#projects" className="btn go big">
            View projects <ArrowDown size={18} strokeWidth={1.75} />
          </a>
          <a href="/#world" className="btn big">
            <CarFront size={20} strokeWidth={1.75} /> Drive the 3D city
          </a>
        </div>
        <div className="hero-tools">
          <button type="button" aria-label="Ask the portfolio assistant" onClick={() => openAssistant()}>
            <MessageCircle size={17} /> Ask AI
          </button>
          <button type="button" aria-label="Open shell" onClick={() => window.dispatchEvent(new CustomEvent("open-shell"))}>
            <Terminal size={17} /> Shell
          </button>
          <PlaylistButton />
        </div>
      </div>
      <div className="hero-foot">
        <ul aria-label="Tech stack">
          {stack.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
        <nav aria-label="Highlights" className="highlights">
          {stats.map(([id, figure, label]) => (
            <a key={id} href={"#" + id}>
              <strong>{figure}</strong>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}
