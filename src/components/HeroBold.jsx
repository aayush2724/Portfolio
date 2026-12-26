import { useLayoutEffect } from "react"
import { openAssistant } from "../lib/assistantEvents"
import { ArrowDown, CarFront, MessageCircle, Terminal } from "lucide-react"
import { PlaylistButton } from "./Playlist"
import Shot from "./Shot"
import { useAgo } from "./Title"
import { useIstClock } from "../context/useIstClock"
import { useLook } from "../lib/look"

export function PortfolioTools({ onClose }) {
  return (
    <div className="hero-tools">
      <button type="button" aria-label="Ask the portfolio assistant" onClick={() => { onClose?.(); openAssistant() }}>
        <MessageCircle size={17} /> Ask AI
      </button>
      <button type="button" aria-label="Open shell" onClick={() => { onClose?.(); window.dispatchEvent(new CustomEvent("open-shell")) }}>
        <Terminal size={17} /> Shell
      </button>
      <PlaylistButton onOpen={onClose} />
    </div>
  )
}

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
          <div className="portrait">
            <img src="/portrait-448.webp" width="448" height="595" alt="Aayush Kumar" />
            <svg viewBox="0 0 32 28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M5 14 7 4M14 17 23 7M19 24 29 21" />
            </svg>
          </div>
          <p>
            <b>
              <span className="dot" /> Open to work
            </b>
            <span>Mysore, India · {time} IST</span>
          </p>
        </div>
        <h1 className="name" aria-label="Aayush Kumar">
          <span aria-hidden="true">Aayush</span> <span aria-hidden="true">Kumar</span>
        </h1>
        <h2>Backend &amp; AI Engineer</h2>
        <p>
          At HSH Technologies, I build software that turns long email threads into air freight quotes.
        </p>
        <div className="ways">
          <a href="#projects" className="btn go big">
            View projects <ArrowDown size={18} strokeWidth={1.75} />
          </a>
          <a href="/#world" className="quiet-link">
            <CarFront size={20} strokeWidth={1.75} /> Drive in 3D
          </a>
        </div>
      </div>
    </section>
  )
}
