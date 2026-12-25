import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import { achievements } from "../data/storyData"

/** The museum's catalogue: one ruled row per result, with the proof on the right. */
export default function AchievementsSection() {
  return (
    <section id="achievements" className="scene">
      <SectionHead id="achievements" title="Achievements" />
      <ol className="ledger column">
        {achievements.map((item) => (
          <li key={item.id}>
            <Reveal y={16}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <b>{item.tag}</b>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  )
}
