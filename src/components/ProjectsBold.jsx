import { useState, useEffect, useRef, useCallback, lazy, Suspense } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, ArrowRight, Search, Wrench } from "lucide-react"
import ProjectStage, { webpSrcSet } from "./ProjectStage"
import SectionHead from "./SectionHead"
import CaseStudyModal from "./CaseStudyModal"
import { reducedMotion } from "../context/motion"
import { navigate } from "../lib/route"
import { getCaseStudyByName } from "../data/caseStudies"
import { filterProjectsBySkills } from "../data/featuredProjects"

/** Only for a project without a demo or a repository, so it loads when it is asked for. */
const LazyDevPage = lazy(() => import("./LazyDevPage"))

const DECK_RETURN = "deck:return"

/** The project id to reopen the deck on, read once per return. */
function readDeckReturn() {
  try {
    return sessionStorage.getItem(DECK_RETURN)
  } catch {
    return null
  }
}

/**
 * Into a case study with a shared-element morph: the screenshot on the deck
 * and the cover on the page carry the same view-transition-name, so the
 * browser grows one into the other while the rest crossfades. Where the View
 * Transitions API is missing (or motion is reduced) it is a plain route change.
 * The new state is captured once the page's cover exists (capped, so a slow
 * chunk can't freeze the screen).
 */
function openCaseStudy(id) {
  const go = () => {
    navigate(`/work/${id}`)
  }
  if (!document.startViewTransition || reducedMotion()) return go()
  document.startViewTransition(() => {
    go()
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
    // Event-driven, not frame-polled: resolves the moment the cover mounts,
    // or after 1.2 s — well inside the browser's own DOM-update timeout.
    return new Promise((resolve) => {
      const ready = () => document.querySelector("[data-vt='case-cover']")
      if (ready()) return resolve()
      let cap = 0
      const obs = new MutationObserver(() => ready() && done())
      const done = () => {
        obs.disconnect()
        clearTimeout(cap)
        resolve()
      }
      obs.observe(document.body, { childList: true, subtree: true })
      cap = setTimeout(done, 1200)
    })
  })
}

export default function ProjectsBold() {
  const [selectedProject, setSelectedProject] = useState(null)
  const [lazyDevOpen, setLazyDevOpen] = useState(false)
  // Latches true on first open so the lazy chunk stays mounted for its exit.
  const [lazyDevMounted, setLazyDevMounted] = useState(false)
  const [lazyDevProject, setLazyDevProject] = useState(null)
  // A stack assembled in the Tech Stack tray, not a single chip: the
  // section listens for the whole set and shows best-matching projects first.
  const [filterSkills, setFilterSkills] = useState([])
  const [query, setQuery] = useState("")
  const lineup = useRef(null)
  // The deck is paged rather than scrolled now, so position is an index and a
  // direction (which way the next card should enter from) instead of a scrollLeft.
  // Coming back from a case study (its "cd ~/projects" or the browser's Back):
  // reopen the deck on the project the visitor left from.
  const [[index, direction], setDeck] = useState(() => {
    const id = readDeckReturn()
    const at = id == null ? -1 : filterProjectsBySkills([]).findIndex((p) => String(p.id) === id)
    return [Math.max(0, at), 1]
  })

  useEffect(() => {
    const handleFilter = (e) => {
      // `skills` is the current protocol; `skill` is kept for any single-chip
      // caller that predates the tray.
      const next = e.detail?.skills ?? (e.detail?.skill ? [e.detail.skill] : [])
      setQuery("")
      setFilterSkills(next)
      // A new filter yields a different deck; start it at the front.
      setDeck([0, 1])
    }
    const handleClear = () => setFilterSkills([])
    window.addEventListener('filter-projects', handleFilter)
    window.addEventListener('clear-filter', handleClear)
    return () => {
      window.removeEventListener('filter-projects', handleFilter)
      window.removeEventListener('clear-filter', handleClear)
    }
  }, [])

  // ...and put the stage back in view once this section has mounted.
  // The key is cleared inside the timer, not before it: StrictMode runs this
  // effect twice in development, and clearing early left the second run with
  // nothing to restore.
  useEffect(() => {
    if (readDeckReturn() == null) return undefined
    const t = setTimeout(() => {
      try {
        sessionStorage.removeItem(DECK_RETURN)
      } catch {
        // nothing to clear
      }
      const stage = document.querySelector("#projects [data-cursor='Drag']")
      if (!stage) return
      const r = stage.getBoundingClientRect()
      const y = window.scrollY + r.top - Math.max(0, (window.innerHeight - r.height) / 2)
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true })
      else window.scrollTo(0, y)
    }, 150)
    return () => clearTimeout(t)
  }, [])

  // Warm the case-study chunk while idle, so the first morph isn't waiting on a download.
  useEffect(() => {
    const ric = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500))
    const id = ric(() => import("./CaseStudyPage"))
    return () => (window.cancelIdleCallback || clearTimeout)(id)
  }, [])

  const handleViewDescription = (project) => {
    const caseStudy = getCaseStudyByName(project.title)
    if (caseStudy) {
      // A project with a case study has its own page (/work/:id): the full
      // README in a reading layout, linkable and shareable. The dialog stays
      // for projects without one.
      try {
        sessionStorage.setItem(DECK_RETURN, String(project.id))
      } catch {
        // no storage — the deck simply starts at the front on return
      }
      openCaseStudy(caseStudy.id)
    } else {
      setSelectedProject(project)
    }
  }

  const handleViewDemo = (project) => {
    if (project.demo) {
      // Has a live deployment — open it
      window.open(project.demo, "_blank", "noopener,noreferrer")
    } else {
      // No deployment — show the funny lazy dev page
      setLazyDevProject(project)
      setLazyDevMounted(true)
      setLazyDevOpen(true)
    }
  }

  const match = query.trim().toLowerCase()
  const projects = filterProjectsBySkills(filterSkills)
  const filteredProjects = match ? projects.filter((project) =>
    [project.title, project.badge, ...project.tags].some((term) => term?.toLowerCase().includes(match))
  ) : projects
  const total = filteredProjects.length

  const pick = (i) => setDeck(([from]) => [i, i < from ? -1 : 1])
  // Swipe and arrow navigation wrap at both ends.
  const step = useCallback(
    (delta) => {
      setDeck(([i]) => {
        if (total < 1) return [0, delta]
        return [(i + delta + total) % total, delta]
      })
    },
    [total]
  )

  /* Clearing a filter can shrink the deck under the current index — clamp
     rather than render an undefined project. */
  const safeIndex = total ? Math.min(index, total - 1) : 0

  // Keep the selected thumbnail in view without moving the page vertically.
  useEffect(() => {
    const strip = lineup.current
    if (!strip) return
    const item = strip.children[safeIndex]
    strip.scrollTo({ left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2, behavior: reducedMotion() ? "instant" : "smooth" })
  }, [safeIndex, total])

  const navigateThumbnail = (event, i) => {
    const targets = { ArrowLeft: (i + total - 1) % total, ArrowRight: (i + 1) % total, Home: 0, End: total - 1 }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    const to = targets[event.key]
    lineup.current.children[to].querySelector("button").focus({ preventScroll: true })
    pick(to)
  }

  const clearFilter = () => {
    setQuery("")
    setDeck([0, 1])
    setFilterSkills([])
    window.dispatchEvent(new CustomEvent("clear-filter"))
  }

  return (
    <section id="projects" className="scene">
      <SectionHead id="projects" title="Projects" />
      <div className="column">
        <div className="project-tools">
          <label>
            <Search size={18} aria-hidden="true" />
            <input type="search" value={query} placeholder="Project or tech" aria-label="Search projects" onChange={(event) => {
              setQuery(event.target.value)
              setDeck([0, 1])
            }} />
          </label>
          <span role="status" aria-atomic="true">
            {total ? <><span className="sr-only">{filteredProjects[safeIndex].title}, </span>{safeIndex + 1} / {total}</> : "No matches"}
          </span>
        </div>
        <AnimatePresence>
          {filterSkills.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="filters">
              <span className="muted">Built with</span>
              {filterSkills.map((skill) => (
                <b key={skill}>{skill}</b>
              ))}
              <button type="button" className="quiet-link" onClick={clearFilter}>
                Show all projects
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {total > 0 ? (
          <ProjectStage
            project={filteredProjects[safeIndex]}
            total={total}
            direction={direction}
            onStep={step}
            onViewDescription={handleViewDescription}
            onViewDemo={handleViewDemo}
          />
        ) : (
          <div className="no-projects">
            <p>{match ? <>No projects match “{query.trim()}”.</> : <>No project uses {filterSkills.join(" or ")} yet.</>}</p>
            <button type="button" className="btn" onClick={clearFilter}>
              Show all projects
            </button>
          </div>
        )}

        {total > 1 && (
          <nav className="lineup" aria-label="Project navigation">
            <button type="button" onClick={() => step(-1)} aria-label="Previous project" className="btn icon">
              <ArrowLeft size={20} strokeWidth={1.75} />
            </button>
            <ul ref={lineup}>
              {filteredProjects.map((p, i) => (
                <li key={p.id}>
                  <button type="button" onClick={() => pick(i)} onKeyDown={(event) => navigateThumbnail(event, i)} aria-current={i === safeIndex ? "true" : undefined}>
                    <img src={webpSrcSet(p.image)?.split(" ")[0] ?? p.image} alt="" loading="lazy" decoding="async" />
                    {p.title}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => step(1)} aria-label="Next project" className="btn icon">
              <ArrowRight size={20} strokeWidth={1.75} />
            </button>
          </nav>
        )}
        <p className="note">
          <Wrench size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>
            Some live demos may be offline. You can still browse the code and case studies.
          </span>
        </p>
      </div>

      <CaseStudyModal project={selectedProject} onClose={() => setSelectedProject(null)} />

      {/* Kept mounted once opened: it animates its own way out. */}
      {lazyDevMounted && (
        <Suspense fallback={null}>
          <LazyDevPage
            isOpen={lazyDevOpen}
            onClose={() => setLazyDevOpen(false)}
            projectTitle={lazyDevProject?.title ?? ""}
            githubLink={lazyDevProject?.link ?? "https://github.com/aayush2724"}
          />
        </Suspense>
      )}
    </section>
  )
}
