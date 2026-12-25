import { useRef } from "react"
import { useInView } from "framer-motion"
import { ArrowRight } from "lucide-react"
import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import { MD_CTX, renderMarkdown } from "./GithubReadme"
import { NOW, POSTS } from "../data/posts"
import { BLOG_SCENARIOS } from "../data/blogScenarios"
import { formatDate } from "../data/content"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** The year as the scale of a radio, tuned to the day this section was last changed. */
function Tuner({ date }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: 0.6 })
  const [year, month, day] = date.split("-").map(Number)
  const share = (month - 1 + (day - 1) / new Date(year, month, 0).getDate()) / 12
  return (
    <div className="tuner" ref={ref} data-seen={seen}>
      <ol aria-hidden="true">
        {MONTHS.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
      <p style={{ "--at": share * 100 + "%" }} data-late={share > 0.7}>
        <span>Updated {formatDate(date)}</span>
      </p>
    </div>
  )
}

/**
 * Now: what I'm doing at the moment, from src/content/now.md, plus the latest
 * posts. Each `## Heading` in now.md becomes a row, except Listening: the live
 * ListenBrainz card is Beyond code's, and showing it twice made two sections do
 * one job.
 */
export default function NowSection() {
  const latest = POSTS.slice(0, 3)
  return (
    <section id="now" className="scene">
      <SectionHead id="now" title="Now" aside="What I'm actually doing at the moment, not a bio." />
      <div className="column">
        {NOW.updated && <Tuner date={NOW.updated} />}
        <div className="now-rows">
          {NOW.sections
            .filter((s) => !/^listening$/i.test(s.title))
            .map((s) => (
              <Reveal key={s.title}>
                <h3>{s.title}</h3>
                <div className="now-card">{renderMarkdown(s.body, MD_CTX)}</div>
              </Reveal>
            ))}
        </div>

        {latest.length > 0 && (
          <Reveal className="latest">
            <div>
              <h3>Recent writing</h3>
              <a href="/blog" className="quiet-link">
                All posts <ArrowRight size={18} strokeWidth={1.75} />
              </a>
            </div>
            <ol>
              {latest.map((p) => (
                <li key={p.slug}>
                  <a href={`/blog/${p.slug}`}>
                    {BLOG_SCENARIOS[p.slug] && <img src={`/blog/${BLOG_SCENARIOS[p.slug].cover}-small.webp`} alt="" loading="lazy" decoding="async" />}
                    <small>
                      {formatDate(p.date)}, {p.minutes} min
                    </small>
                    <b>{p.title}</b>
                    <span>{p.summary}</span>
                  </a>
                </li>
              ))}
            </ol>
          </Reveal>
        )}
      </div>
    </section>
  )
}
