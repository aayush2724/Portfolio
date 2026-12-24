import { motion, useReducedMotion, useSpring } from "framer-motion"
import { ArrowUpRight, MapPin, Terminal } from "lucide-react"
import { LEETCODE_SOLVED, REPO_COUNT, HACKATHONS } from "../data/stats"
import { useIstClock } from "../context/useIstClock"

const stats = [
  ["stats", LEETCODE_SOLVED, "+", "DSA problems solved"],
  ["projects", REPO_COUNT, "+", "Projects shipped"],
  ["achievements", HACKATHONS, "×", "Hackathon finalist"],
]
// Stickers around the portrait: the stack that recurs across the case studies.
const stack = ["Python", "FastAPI", "LangGraph", "PostgreSQL", "Docker"]

// DOM property names, so the intro can hand this to an Image (TextPortfolio.jsx).
export const PORTRAIT = {
  sizes: "(max-width: 767px) 78vw, (max-width: 1200px) 34vw, 420px",
  srcset: "/portrait-448.webp 448w, /portrait-896.webp 896w",
  src: "/portrait-896.jpg",
}

export default function HeroBold({ introDone = true }) {
  const time = useIstClock()
  const reduced = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 180, damping: 20 })
  const rotateY = useSpring(0, { stiffness: 180, damping: 20 })

  function tiltPortrait(event) {
    if (reduced || event.pointerType !== "mouse") return
    const rect = event.currentTarget.getBoundingClientRect()
    rotateX.set(12 * (0.5 - (event.clientY - rect.top) / rect.height))
    rotateY.set(16 * ((event.clientX - rect.left) / rect.width - 0.5))
  }

  return (
    <section id="hero" className="skyline-hero" data-ready={introDone}>
      <div className="hero-scene">
        <div className="hero-copy">
          <span className="hero-location">
            <MapPin size={16} /> Mysore, India · {time} IST
          </span>
          <h1>
            Aayush <span>Kumar</span>
          </h1>
          <h2>Backend &amp; AI Engineer</h2>
          <p>
            I build APIs and AI tools at HSH Technologies, study computer science at NIE Mysore and lead our
            OWASP student chapter.
          </p>
          <div className="hero-actions">
            <a href="#projects">
              View projects <ArrowUpRight size={19} />
            </a>
            <button onClick={() => window.dispatchEvent(new CustomEvent("open-shell"))}>
              <Terminal size={18} /> Open shell
            </button>
          </div>
        </div>
        <motion.div
          className="hero-character"
          style={reduced ? undefined : { transformPerspective: 950, rotate: 2, rotateX, rotateY }}
          onPointerMove={tiltPortrait}
          onPointerLeave={() => {
            rotateX.set(0)
            rotateY.set(0)
          }}
        >
          <img
            src={PORTRAIT.src}
            srcSet={PORTRAIT.srcset}
            sizes={PORTRAIT.sizes}
            width="896"
            height="1190"
            alt="Aayush Kumar"
            loading="eager"
          />
          <span>Open to work</span>
          <ul className="hero-stickers" aria-label="Tech stack">
            {stack.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </motion.div>
      </div>
      <nav aria-label="Highlights">
        {stats.map(([id, end, suffix, label]) => (
          <a key={id} href={"#" + id}>
            <strong>
              {end}{suffix}
            </strong>
            {label}
          </a>
        ))}
      </nav>
    </section>
  )
}
