import { useEffect, useLayoutEffect, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react"
import GithubReadme, { readmeHeadings } from "./GithubReadme"
import PageBar from "./PageBar"
import Reveal from "./Reveal"
import Rise from "./Rise"
import Shot from "./Shot"
import { webpSrcSet } from "./ProjectStage"
import { caseStudies, getCaseStudyById } from "../data/caseStudies"
import { FEATURED_PROJECTS } from "../data/featuredProjects"
import { slugForCaseStudyId, slugForFeaturedId } from "../data/projectSlugs"
import portfolioData from "../data/portfolioData.json"
import { HOME_META, workMeta } from "../data/pages"
import { usePageMeta } from "../lib/pageMeta"
import { openAssistant } from "../lib/assistantEvents"
import "./pages.css"

/**
 * Standalone case-study page, served at /work/:id.
 *
 * The body is still the repository's own README — the one description the
 * owner maintains, and the reason hand-written problem/outcome sections were
 * retired. This page only gives it a frame: a header (title, the one-line
 * summary the home card shows, the cover), a strip of checkable facts (stack,
 * the repo's language and last-updated date from the GitHub sync, collaborator
 * credit where a teammate is named), a contents list built from the README's
 * own sections, and a way on to the next project.
 */

const monthYear = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : null
}

/** Everything the frame shows that isn't the README, from data that can be checked. */
function factsFor(cs) {
  const slug = slugForCaseStudyId(cs.id)
  const featured = FEATURED_PROJECTS.find((p) => slugForFeaturedId(p.id) === slug)
  const repo = cs.links?.github?.toLowerCase()
  const gh = repo ? (portfolioData.github || []).find((r) => r.url?.toLowerCase() === repo) : null
  // Credit only: shown when the entry names a collaborator ("with Kaki Harshita").
  const team = /\b(with|by)\s+\p{Lu}/u.test(cs.role?.teamSize || "") ? cs.role.teamSize : null
  // The repo's last push (not a ship date, hence the label). The sync keeps the 12 most recent repos; older
  // ones simply show no date.
  return { slug, lede: featured?.description || null, language: gh?.language || null, updated: monthYear(gh?.updatedAt), team }
}

const scrollToReadme = (slug) => {
  const el = document.getElementById(`readme-${slug}`)
  if (!el) return
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -96 })
  else el.scrollIntoView({ behavior: "smooth", block: "start" })
}

/** The project's cover, or its name on an empty board when there is no file. */
function Cover({ src, alt, name }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken)
    return (
      <span className="no-cover" role={alt ? "img" : undefined} aria-label={alt || undefined}>
        {name}
      </span>
    )
  const webp = webpSrcSet(src)
  return (
    <picture>
      {webp && <source type="image/webp" srcSet={webp} sizes="(max-width: 1024px) 92vw, 720px" />}
      <img src={src} alt={alt} decoding="async" onError={() => setBroken(true)} />
    </picture>
  )
}

export default function CaseStudyPage({ id }) {
  const caseStudy = getCaseStudyById(id)
  const [headings, setHeadings] = useState([])

  usePageMeta(caseStudy ? workMeta(caseStudy) : { ...HOME_META, title: "Case study not found — Aayush Kumar" })

  // Focus moves to the page itself so keyboard and screen-reader users start
  // here rather than on <body> after the route change.
  useLayoutEffect(() => {
    document.getElementById("main")?.focus({ preventScroll: true })
  }, [id])
  useEffect(() => {
    setHeadings([])
  }, [id])

  if (!caseStudy) {
    return (
      <main id="main" tabIndex={-1} className="scene page">
        <PageBar href="/#projects" back="Projects" />
        <Shot name="rain" eager />
        <div className="column lost">
          <h1 className="big-title">Case study not found</h1>
          <p>There is no project with that name. Here are the ones that exist:</p>
          <nav aria-label="Case studies" className="ways">
            {caseStudies.map((cs) => (
              <a key={cs.id} href={`/work/${cs.id}`} className="btn">
                {cs.name}
              </a>
            ))}
          </nav>
        </div>
      </main>
    )
  }

  const idx = caseStudies.indexOf(caseStudy)
  const f = factsFor(caseStudy)
  const links = caseStudy.links || {}
  // Only facts that exist: an empty cell reads as broken, not as modest.
  const facts = [
    ["Stack", (caseStudy.tags || []).join(", ")],
    ["Language", f.language],
    ["Repo updated", f.updated],
    ["Team", f.team],
    ["Source", links.github && !f.team ? "Public on GitHub" : null],
  ].filter(([, v]) => v)

  return (
    <main id="main" tabIndex={-1} className="scene page">
      <PageBar href="/#projects" back="Projects" />
      <Shot name="projects" film="wide" className="beside" eager />
      <div className="column">
        <header key={caseStudy.id} className="work-top">
          <div>
            {caseStudy.badge && <p className="project-badge">{caseStudy.badge}</p>}
            <Rise as="h1" id="case-study-title" text={caseStudy.name} className="work-title" />
            {f.lede && <p className="head-aside">{f.lede}</p>}
            <div className="ways">
              {links.demo && (
                <a href={links.demo} target="_blank" rel="noopener noreferrer" className="btn go big">
                  Live demo <ArrowUpRight size={18} strokeWidth={1.75} />
                </a>
              )}
              {links.github && (
                <a href={links.github} target="_blank" rel="noopener noreferrer" className="btn big">
                  Source <ArrowUpRight size={18} strokeWidth={1.75} />
                </a>
              )}
              {f.slug && (
                <button type="button" className="btn big" onClick={() => openAssistant({ projectSlug: f.slug })}>
                  <MessageCircle size={18} strokeWidth={1.75} /> Ask AI
                </button>
              )}
            </div>
            {links.demo_note && <p className="muted">{links.demo_note}</p>}
          </div>
          <div className="board">
            <span className="board-face">
              <span className="board-screen" data-vt="case-cover" style={{ viewTransitionName: "project-cover" }}>
                <Cover src={caseStudy.cover} name={caseStudy.name} alt={`The cover of ${caseStudy.name}`} />
              </span>
              <span className="board-legs" />
              <span className="board-wet" aria-hidden="true">
                <Cover src={caseStudy.cover} name={caseStudy.name} alt="" />
              </span>
            </span>
          </div>
        </header>

        <dl className="facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {!links.github || caseStudy.writeup ? (
          <Reveal className="work-short">
            <h2>How it works</h2>
            <p>{caseStudy.approach?.description || caseStudy.tagline}</p>
            {caseStudy.writeup && (
              <a href={caseStudy.writeup} className="quiet-link">
                Read the development post <ArrowRight size={18} strokeWidth={1.75} />
              </a>
            )}
          </Reveal>
        ) : (
          <div className="work-readme">
            <aside>
              <h2 id="readme-label">README</h2>
              <p className="muted">Live from GitHub</p>
              {headings.length > 0 && (
                <nav aria-label="README sections">
                  {headings.slice(0, 14).map((h) => (
                    <button key={h.slug} type="button" onClick={() => scrollToReadme(h.slug)}>
                      {h.text}
                    </button>
                  ))}
                </nav>
              )}
            </aside>
            <section aria-labelledby="readme-label">
              <GithubReadme repoUrl={links.github} fallback={caseStudy.tagline} article onMarkdown={(md) => setHeadings(readmeHeadings(md))} />
            </section>
          </div>
        )}
        <NextUp idx={idx} />
      </div>
    </main>
  )
}

/** Previous and next, as covers: keep readers moving through the work. */
function NextUp({ idx }) {
  const n = caseStudies.length
  return (
    <nav aria-label="More case studies" className="neighbours">
      {[-1, 1].map((step) => {
        const cs = caseStudies[(idx + step + n) % n]
        return (
          <a key={step} href={`/work/${cs.id}`}>
            <Cover key={cs.id} src={cs.cover} name={cs.name} alt="" />
            <span>
              <small>
                {step < 0 && <ArrowLeft size={16} strokeWidth={1.75} />} {step < 0 ? "Previous" : "Next"} {step > 0 && <ArrowRight size={16} strokeWidth={1.75} />}
              </small>
              <b>{cs.name}</b>
            </span>
          </a>
        )
      })}
    </nav>
  )
}
