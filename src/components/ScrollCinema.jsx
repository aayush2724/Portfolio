import Shot from "./Shot"
import { PlaceTag } from "./SectionHead"
import Reveal from "./Reveal"
import Rise from "./Rise"

export default function ScrollCinema() {
  return (
    <section id="approach" className="scene full" aria-labelledby="approach-title">
      <Shot name="approach" film="wide" />
      <Reveal className="column">
        <PlaceTag id="approach" />
        <Rise id="approach-title" text="The approach" />
        <p>
          <span>
            I start with the <em>unglamorous</em> parts, the job queue, the retries, the eval set, so the part you see can afford to be{" "}
            <strong>bold</strong>.
          </span>
        </p>
      </Reveal>
    </section>
  )
}
