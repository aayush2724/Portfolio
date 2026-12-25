import { useEffect, useRef } from "react"
import { ArrowUpRight, MessageCircle, X } from "lucide-react"
import GithubReadme from "./GithubReadme"
import { slugForFeaturedId } from "../data/projectSlugs"
import { ASSISTANT_OPEN_EVENT, openAssistant } from "../lib/assistantEvents"

/** The README of a project that has no page of its own, read from GitHub. */
export default function CaseStudyModal({ project, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    if (!project) return undefined
    const el = dialog.current
    el.showModal()
    // Lenis would go on scrolling the page behind it.
    window.__lenis?.stop()
    // The assistant would open behind the dialog.
    const leave = () => el.close()
    window.addEventListener(ASSISTANT_OPEN_EVENT, leave)
    return () => {
      window.__lenis?.start()
      window.removeEventListener(ASSISTANT_OPEN_EVENT, leave)
    }
  }, [project])
  if (!project) return null
  const slug = slugForFeaturedId(project.id)
  return (
    <dialog ref={dialog} className="sheet readme-sheet" aria-labelledby="readme-title" data-lenis-prevent="" onClose={onClose}>
      <div className="sheet-top">
        <h2 id="readme-title">{project.title}</h2>
        <button type="button" className="btn icon" aria-label="Close" onClick={() => dialog.current.close()}>
          <X size={20} strokeWidth={1.75} />
        </button>
      </div>
      <ul className="tags" aria-label="Technologies">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <div className="ways">
        {project.demo && (
          <a href={project.demo} target="_blank" rel="noopener noreferrer" className="btn go">
            Live demo <ArrowUpRight size={18} strokeWidth={1.75} />
          </a>
        )}
        {project.link && (
          <a href={project.link} target="_blank" rel="noopener noreferrer" className="btn">
            Source <ArrowUpRight size={18} strokeWidth={1.75} />
          </a>
        )}
        {slug && (
          <button type="button" className="btn" onClick={() => openAssistant({ projectSlug: slug })}>
            <MessageCircle size={18} strokeWidth={1.75} /> Ask AI
          </button>
        )}
      </div>
      {project.link && <GithubReadme repoUrl={project.link} fallback={project.description} article />}
    </dialog>
  )
}
