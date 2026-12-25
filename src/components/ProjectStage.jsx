import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence, useSpring } from "framer-motion"
import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react"
import { useLowPower, usePrefersReducedMotion } from "../context/motion"
import { openAssistant } from "../lib/assistantEvents"
import { slugForFeaturedId } from "../data/projectSlugs"

/**
 * "/auralis-800.jpg" -> "/auralis-400.webp" for the responsive <source>.
 * Returns null for covers with no raster variant (the SVGs), so we don't
 * advertise an SVG as image/webp and hand the browser an undecodable source.
 */
export function webpSrcSet(src) {
  if (!/-800\.(jpg|jpeg|png)$/i.test(src)) return null
  const at = (w) => src.replace(/-800\.(jpg|jpeg|png)$/i, `-${w}.webp`)
  return `${at(400)} 400w, ${at(800)} 800w`
}

const EASE = [0.3, 0.65, 0.3, 1]
const copy = {
  enter: { y: 12, opacity: 0 },
  center: { y: 0, opacity: 1, transition: { duration: 0.6, delay: 0.1, ease: EASE } },
  exit: { opacity: 0, pointerEvents: "none", transition: { duration: 0.18 } },
}

function Cover({ project }) {
  const srcSet = webpSrcSet(project.image || "")
  return (
    <picture>
      {srcSet && <source type="image/webp" srcSet={srcSet} sizes="(min-width: 1024px) 46vw, 90vw" />}
      <img src={project.image} alt="" decoding="async" draggable="false" />
    </picture>
  )
}

const SLATS = 16

/** Changes the poster the way a roadside board does: it is cut into upright slats, and each turns a quarter to show its share of the next one. */
function Poster({ project, direction, still }) {
  const [shown, setShown] = useState(project)
  if (still || shown === project) return <Cover project={project} />
  return (
    <span key={project.id} className="slats" style={{ "--way": direction }} onAnimationEnd={(e) => e.target.matches(direction > 0 ? ".slat:last-child" : ".slat:first-child") && setShown(project)}>
      {Array.from({ length: SLATS }, (_, i) => (
        <span key={i} className="slat" style={{ "--n": i, "--turn": direction > 0 ? i : SLATS - 1 - i }}>
          {[shown, project].map((p, side) => (
            <span key={side}>
              <Cover project={p} />
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

/** One project on a billboard by a wet street, like the ones around the Design lab, with its description beside it. */
export default function ProjectStage({ project, total, direction, onStep, onViewDescription, onViewDemo }) {
  const lowPower = useLowPower()
  const reduced = usePrefersReducedMotion()
  const stage = useRef(null)
  const pitch = useSpring(0, { stiffness: 160, damping: 24 })
  const yaw = useSpring(-9, { stiffness: 160, damping: 24 })

  // A sideways swipe on a trackpad changes the poster. Scrolling down the page stays the page's.
  useEffect(() => {
    const el = stage.current
    let previousTime = -Infinity, previousDirection = 0
    const browse = (event) => {
      if (event.ctrlKey || total < 2 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      event.stopPropagation()
      const dir = Math.sign(event.deltaX), now = performance.now()
      const fresh = now - previousTime > 110 || dir !== previousDirection
      previousTime = now
      previousDirection = dir
      if (fresh) onStep(dir)
    }
    el.addEventListener("wheel", browse, { capture: true, passive: false })
    return () => el.removeEventListener("wheel", browse, true)
  }, [onStep, total])

  function look(event) {
    if (reduced || lowPower || event.pointerType !== "mouse") return
    const box = event.currentTarget.getBoundingClientRect()
    pitch.set((0.5 - (event.clientY - box.top) / box.height) * 5)
    yaw.set(-9 + ((event.clientX - box.left) / box.width - 0.5) * 9)
  }

  return (
    <motion.div
      ref={stage}
      className="project-stage"
      data-cursor="Drag"
      drag={total > 1 ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.12}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 70) onStep(info.offset.x < 0 ? 1 : -1)
      }}
      onPointerMove={look}
      onPointerLeave={() => {
        pitch.set(0)
        yaw.set(-9)
      }}
    >
      <button type="button" className="board" aria-label={`Open the case study for ${project.title}`} onClick={() => onViewDescription(project)}>
        <motion.span className="board-face" style={lowPower ? undefined : { rotateX: pitch, rotateY: yaw }}>
          <span className="board-screen" style={{ viewTransitionName: "project-cover" }}>
            <Poster project={project} direction={direction} still={reduced} />
          </span>
          <span className="board-legs" />
          {/* The street is wet, so the board is in it a second time. */}
          <span className="board-wet">
            <Cover project={project} />
          </span>
        </motion.span>
      </button>

      <div className="project-text">
        <AnimatePresence initial={false}>
          <motion.div key={project.id} variants={reduced ? undefined : copy} initial="enter" animate="center" exit="exit">
            <p className="project-badge">{project.badge}</p>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <ul aria-label="Technologies" className="tags">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className="ways">
              {!project.demo && project.link ? (
                <a href={project.link} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} on GitHub`} className="btn go">
                  GitHub <ArrowUpRight size={18} strokeWidth={1.75} />
                </a>
              ) : (
                <button type="button" onClick={() => onViewDemo(project)} aria-label={`Open the live demo of ${project.title}`} className="btn go">
                  Live demo <ArrowUpRight size={18} strokeWidth={1.75} />
                </button>
              )}
              <button type="button" onClick={() => onViewDescription(project)} aria-label={`Read the description of ${project.title}`} className="btn">
                Read more <ArrowRight size={18} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => openAssistant({ projectSlug: slugForFeaturedId(project.id) })}
                aria-label={`Ask the assistant about ${project.title}`}
                className="btn"
              >
                <MessageCircle size={18} strokeWidth={1.75} /> Ask AI
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
