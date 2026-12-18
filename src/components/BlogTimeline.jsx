import { useState } from "react"
import { formatDate } from "../data/content"
import { RouteLink } from "./NowSection"

const monthDay = (date) => formatDate(date).split(" ").slice(0, 2).join(" ")

export default function BlogTimeline({ posts }) {
  const [index, setIndex] = useState(0)
  const active = posts[index]

  return (
    <section aria-labelledby="translog-timeline" className="mt-10 overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--journal-paper)] p-5 sm:p-8">
      <h2 id="translog-timeline" className="font-display text-2xl uppercase text-[var(--fg)]">
        Translog engineering timeline
      </h2>
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="min-w-0">
          <div role="group" aria-label="Timeline dates" className="my-5 flex flex-wrap gap-2">
            {posts.map((post, step) => (
              <button
                key={post.slug}
                type="button"
                aria-pressed={step === index}
                aria-label={`${formatDate(post.date)}, ${post.milestone}`}
                onClick={() => setIndex(step)}
                className="blog-filter"
              >
                {monthDay(post.date)}
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true" className="min-h-36">
            <p className="font-mono text-xs text-[var(--accent)]">{active.metric}</p>
            <h3 className="mt-2 font-display text-xl text-[var(--fg)]">{active.milestone}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{active.summary}</p>
          </div>
          <RouteLink
            to={`#/blog/${active.slug}`}
            className="inline-block text-sm font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            Read this entry <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
        <div className="blog-timeline-model" aria-hidden="true">
          <div className="blog-timeline-stack">
            {posts.map((post, step) => (
              <span
                key={post.slug}
                className="blog-timeline-layer"
                data-selected={step === index}
                style={{ "--layer-height": `${step * 20}px` }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
