import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { ArrowRight, X } from "lucide-react"
import SectionHead from "./SectionHead"
import ToolRow from "./ToolRow"
import { Stagger, StaggerItem } from "./Reveal"
import { useLowPower, usePrefersReducedMotion } from "../context/motion"
import { filterProjectsBySkills, countProjectsForSkill } from "../data/featuredProjects"

/**
 * The stack as five classes at the Tech school. A card runs its small demo
 * under the pointer (once, on arrival, where there is no pointer) and opens a
 * sheet with every tool; a tool there shows the projects built with it.
 */
const STACK = [
  {
    label: "Frontend",
    headline: "Interfaces",
    demo: "ui",
    skills: [
      "React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion",
      "Three.js", "GSAP", "Vite", "Pyodide / WebAssembly", "Responsive Design",
    ],
  },
  {
    label: "Backend",
    headline: "Systems",
    demo: "api",
    skills: [
      "FastAPI", "Node.js", "Express", "REST APIs", "WebSockets", "Server-Sent Events",
      "PostgreSQL", "Redis", "MongoDB", "RQ", "Drizzle", "Prisma", "JWT", "OAuth 2.0", "Nginx",
    ],
  },
  {
    label: "Languages",
    headline: "Foundations",
    demo: "sort",
    skills: [
      "Python", "C++", "Java", "JavaScript", "TypeScript", "SQL", "Bash",
      "DSA", "System Design", "OOP", "Linux",
    ],
  },
  {
    label: "AI and ML",
    headline: "Intelligence",
    demo: "agent",
    skills: [
      "LLMs", "RAG", "LangChain", "LangGraph", "Agentic AI",
      "Embeddings", "FAISS", "Vector Search", "Hugging Face Transformers",
      "Zero-shot NLI", "Prompt Engineering", "LLM Evals", "Groq / Gemini APIs",
      "PyTorch", "OpenCV",
    ],
  },
  {
    label: "Tooling",
    headline: "Shipping",
    demo: "deploy",
    skills: [
      "Docker", "Linux", "Git", "GitHub Actions", "CI/CD", "Playwright",
      "Railway", "Render", "Vercel", "Firebase", "Sanity CMS", "Postman",
    ],
  },
]

/* ── Demos ─────────────────────────────────────────────────────────────────
   Each is a 40px strip and `active` plays or rewinds it. Colours change through
   CSS transitions, because Framer cannot interpolate var() values. */

function DemoUI({ active }) {
  return (
    <div className="flex items-center gap-4 h-full">
      <div
        className="relative w-10 h-6 rounded-full border shrink-0 transition-colors duration-300"
        style={{
          borderColor: "rgb(255 246 230 / 0.2)",
          background: active ? "rgb(var(--accent-rgb) / 0.15)" : "rgb(255 246 230 / 0.06)",
        }}
      >
        <motion.div
          className="absolute top-1 left-1 w-4 h-4 rounded-full transition-colors duration-300"
          style={{ background: active ? "var(--accent)" : "var(--muted)" }}
          animate={{ x: active ? 16 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 26 }}
        />
      </div>
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgb(255 246 230 / 0.12)" }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: "var(--accent)" }}
          animate={{ width: active ? "100%" : "12%" }}
          transition={{ type: "spring", stiffness: 130, damping: 19 }}
        />
      </div>
      <span className="shrink-0 text-xs" style={{ color: "var(--muted)" }}>
        {active ? "60fps" : "idle"}
      </span>
    </div>
  )
}

const API_LINE = "GET /api/health → 200 OK · 38ms"

function DemoApi({ active }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!active) {
      setN(0)
      return
    }
    const t = setInterval(() => {
      setN((v) => {
        if (v >= API_LINE.length) {
          clearInterval(t)
          return v
        }
        return v + 1
      })
    }, 26)
    return () => clearInterval(t)
  }, [active])
  return (
    <div className="font-mono text-xs h-full flex items-center whitespace-nowrap overflow-hidden" style={{ color: "var(--muted)" }}>
      <span style={{ color: "var(--accent)" }}>$</span>
      <span className="ml-2">{API_LINE.slice(0, n)}</span>
      <span style={{ color: "var(--accent)" }}>▍</span>
    </div>
  )
}

const UNSORTED = [3, 7, 2, 8, 5, 1, 6, 4]
const SORTED = [...UNSORTED].sort((a, b) => a - b)

function DemoSort({ active }) {
  const vals = active ? SORTED : UNSORTED
  return (
    <div className="flex items-end gap-1.5 h-full pb-0.5">
      {vals.map((v, i) => (
        <motion.div
          key={i}
          className="w-2 rounded-sm transition-colors duration-300"
          style={{ background: active ? "var(--accent)" : "rgb(255 246 230 / 0.3)" }}
          animate={{ height: `${v * 9 + 16}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 24, delay: i * 0.045 }}
        />
      ))}
      <span className="ml-3 self-center text-xs" style={{ color: "var(--muted)" }}>
        {active ? "O(n log n)" : "unsorted"}
      </span>
    </div>
  )
}

const AGENT_STEPS = ["plan", "retrieve", "rerank", "generate"]

function DemoAgent({ active }) {
  return (
    <div className="font-mono text-xs h-full flex items-center gap-x-2 whitespace-nowrap overflow-hidden" style={{ color: "var(--muted)" }}>
      <span style={{ color: "var(--accent)" }}>&gt;</span>
      {AGENT_STEPS.map((s, i) => (
        <motion.span
          key={s}
          className="inline-flex items-center gap-x-2"
          initial={false}
          animate={{ opacity: active ? 1 : 0.22 }}
          transition={{ delay: active ? i * 0.32 : 0, duration: 0.25 }}
        >
          {s}
          {i < AGENT_STEPS.length - 1 && <span style={{ color: "rgb(255 246 230 / 0.3)" }}>→</span>}
        </motion.span>
      ))}
      <motion.span
        initial={false}
        animate={{ opacity: active ? 1 : 0 }}
        transition={{ delay: active ? AGENT_STEPS.length * 0.32 : 0, duration: 0.25 }}
        style={{ color: "var(--accent)" }}
      >
        ✓
      </motion.span>
    </div>
  )
}

const DEPLOY_STAGES = ["build", "test", "deploy"]

function DemoDeploy({ active }) {
  return (
    <div className="font-mono text-xs h-full flex items-center gap-3 whitespace-nowrap overflow-hidden" style={{ color: "var(--muted)" }}>
      {DEPLOY_STAGES.map((s, i) => (
        <motion.span
          key={s}
          className="inline-flex items-center gap-1.5"
          initial={false}
          animate={{ opacity: active ? 1 : 0.3 }}
          transition={{ delay: active ? i * 0.38 : 0, duration: 0.25 }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full inline-block transition-colors duration-300"
            style={{ background: active ? "var(--accent)" : "rgb(255 246 230 / 0.26)", transitionDelay: active ? `${i * 0.38}s` : "0s" }}
          />
          {s}
        </motion.span>
      ))}
      <motion.span
        initial={false}
        animate={{ opacity: active ? 1 : 0 }}
        transition={{ delay: active ? DEPLOY_STAGES.length * 0.38 : 0, duration: 0.3 }}
        className="inline-flex items-center gap-1.5"
        style={{ color: "var(--accent)" }}
      >
        <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: "var(--accent)" }} />
        live
      </motion.span>
    </div>
  )
}

const DEMOS = { ui: DemoUI, api: DemoApi, sort: DemoSort, agent: DemoAgent, deploy: DemoDeploy }

function StackCard({ cat, onOpen }) {
  const lowPower = useLowPower()
  const reduced = usePrefersReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [seen, setSeen] = useState(false)
  const Demo = DEMOS[cat.demo]
  const rest = cat.skills.length - 6
  return (
    <motion.button
      type="button"
      className="skill-card panel"
      aria-haspopup="dialog"
      data-cursor="Open"
      onClick={() => onOpen(cat)}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onViewportEnter={() => setSeen(true)}
    >
      <span className="muted">{cat.label}</span>
      <h3>{cat.headline}</h3>
      <div className="h-10 my-6">
        <Demo active={reduced || (lowPower ? seen : hovered)} />
      </div>
      <p>
        {cat.skills.slice(0, 6).join(", ")} <b>and {rest} more</b>
      </p>
    </motion.button>
  )
}

function filterBy(skills) {
  window.dispatchEvent(new CustomEvent("filter-projects", { detail: { skills, skill: skills[0] } }))
  document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })
}

export default function SkillsMarquee() {
  const [open, setOpen] = useState(null)
  const sheet = useRef(null)
  const matches = open ? filterProjectsBySkills(open.skills) : []
  const pick = (skills) => {
    sheet.current.close()
    filterBy(skills)
  }
  const show = (cat) => {
    setOpen(cat)
    sheet.current.showModal()
  }

  return (
    <section id="skills" className="scene">
      <SectionHead id="skills" title="Skills" aside="Open a discipline to see every tool in it and what I built with them." />
      <div className="column">
        <ToolRow />
        <Stagger className="skill-cards">
          {STACK.map((cat) => (
            <StaggerItem key={cat.label}>
              <StackCard cat={cat} onOpen={show} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <dialog ref={sheet} data-lenis-prevent="" aria-labelledby="skill-title" className="sheet skill-sheet">
        {open && (
          <>
            <div className="sheet-top">
              <div>
                <p className="muted">{open.label}</p>
                <h2 id="skill-title">{open.headline}</h2>
              </div>
              <button type="button" className="btn icon" aria-label="Close" onClick={() => sheet.current.close()}>
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>
            <ul className="skill-tools">
              {open.skills.map((skill) => {
                // A tool nothing in the deck is tagged with is shown, but not as
                // a filter: it would lead to an empty list of projects.
                const n = countProjectsForSkill(skill)
                return (
                  <li key={skill}>
                    {n ? (
                      <button type="button" className="btn" onClick={() => pick([skill])} title={`${n} project${n === 1 ? "" : "s"} built with ${skill}`}>
                        {skill} <span className="muted">{n}</span>
                      </button>
                    ) : (
                      <span className="muted">{skill}</span>
                    )}
                  </li>
                )
              })}
            </ul>
            {matches.length > 0 && (
              <>
                <h3>Built with these</h3>
                <div className="quests">
                  {matches.slice(0, 4).map((p) => (
                    <a
                      key={p.id}
                      href="#projects"
                      onClick={(e) => {
                        e.preventDefault()
                        pick(p.tags)
                      }}
                    >
                      {p.title} <span>{p.tags.join(", ")}</span>
                    </a>
                  ))}
                </div>
                <button type="button" className="btn go" onClick={() => pick(open.skills)}>
                  See all {matches.length} projects <ArrowRight size={18} strokeWidth={1.75} />
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  )
}
