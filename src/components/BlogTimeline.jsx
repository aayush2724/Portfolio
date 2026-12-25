import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { formatDate } from "../data/content"
import { useLook } from "../lib/look"

const monthDay = (date) => formatDate(date).split(" ").slice(0, 2).join(" ")

/** The five days of rebuilding Translog as stops on a street. The car drives to the one picked. */
export default function BlogTimeline({ posts }) {
  const [index, setIndex] = useState(0)
  const { paint } = useLook()
  const active = posts[index]

  return (
    <section aria-labelledby="translog-timeline" className="panel stops">
      <h2 id="translog-timeline">Translog engineering timeline</h2>
      <div role="group" aria-label="Timeline dates" className="stops-road" style={{ "--stops": posts.length, "--at": index }}>
        {posts.map((post, step) => (
          <button key={post.slug} type="button" aria-pressed={step === index} aria-label={`${formatDate(post.date)}, ${post.milestone}`} onClick={() => setIndex(step)}>
            <span>{monthDay(post.date)}</span>
          </button>
        ))}
        <span className="stops-car" aria-hidden="true">
          <i className="beam" />
          <img src="/city/car-top.webp" alt="" />
          {paint && <i className="car-paint top" />}
        </span>
      </div>
      <div aria-live="polite" aria-atomic="true" className="stops-text">
        <h3>{active.milestone}</h3>
        <p>{active.summary}</p>
        <b>{active.metric}</b>
      </div>
      <a href={`/blog/${active.slug}`} className="quiet-link">
        Read this entry <ArrowRight size={18} strokeWidth={1.75} />
      </a>
    </section>
  )
}
