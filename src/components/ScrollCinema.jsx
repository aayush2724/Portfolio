import Shot from "./Shot"
import { PlaceTag } from "./SectionHead"
import Reveal from "./Reveal"
// The packet pauses at the saved checkpoint before the second worker picks it up.
function Handoff() {
  return (
    <svg className="handoff" viewBox="0 0 320 74" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M48 37H272" strokeDasharray="2 6" opacity=".42" />
      <path className="handoff-line" d="M48 37H272" pathLength="1" />
      <circle cx="160" cy="37" r="5" fill="var(--bg)" />
      {[28, 292].map((x, i) => (
        <g key={x} transform={`translate(${x} 37)`}>
          <g className={i ? "receiver" : "sender"}>
            <path d="M0 -14V-20" />
            <circle cy="-22" r="2" fill="currentColor" />
            <rect x="-20" y="-14" width="40" height="30" rx="10" fill="var(--bg)" />
            <path d="M-8 -3v5M8 -3v5" strokeWidth="3.5" />
            <path d={i ? "M-4 6Q0 10 4 6" : "M-4 8Q0 4 4 8"} />
            <path d="M-12 20h5M7 20h5" strokeWidth="3" />
          </g>
        </g>
      ))}
      <g className="packet" stroke="var(--bg)" strokeWidth="1.6">
        <rect x="48" y="29" width="22" height="16" rx="4" fill="currentColor" />
        <path d="m50 32 9 6 9-6" />
      </g>
    </svg>
  )
}

export default function ScrollCinema() {
  return (
    <section id="approach" className="scene full" aria-labelledby="approach-title">
      <Shot name="approach" film="wide" />
      <Reveal className="column">
        <PlaceTag id="approach" />
        <h2 id="approach-title">The approach</h2>
        <p>
          <span>
            If a worker crashes mid-scan, how does the <em>next one take over?</em>
          </span>
        </p>
        <Handoff />
        <a className="quiet-link" href="/blog/durable-background-jobs-with-postgresql">How I designed the Argus job queue →</a>
      </Reveal>
    </section>
  )
}
