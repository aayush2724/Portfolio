import { useState } from "react"
import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import { achievements } from "../data/storyData"

/** The museum's catalogue: one ruled row per result, with the proof on the right. */
export default function AchievementsSection() {
  const [expanded, setExpanded] = useState(false)
  return (
    <section id="achievements" className="scene">
      <SectionHead id="achievements" title="Achievements" />
      <ol className="ledger column" id="achievement-list" data-expanded={expanded}>
        {achievements.map((item) => (
          <li key={item.id}>
            <Reveal>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <b>{item.tag}</b>
            </Reveal>
          </li>
        ))}
      </ol>
      <div className="ledger-toggle column">
        <button type="button" className="quiet-link" aria-controls="achievement-list" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show highlights" : `View all ${achievements.length} achievements`}
        </button>
      </div>
    </section>
  )
}
