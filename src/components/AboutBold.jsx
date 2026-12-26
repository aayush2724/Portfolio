import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import ScrollRevealText from "./ScrollRevealText"

const FACTS = [
  ["Studying", "3rd-year B.E. CSE (AI & ML), NIE Mysore, 9.3/10 CGPA"],
  ["Open to", "Remote internships, freelance work and collaborations"],
  ["Into", "Guitar, DSA, system design, open source"],
]

/** The facts, on the licence that goes with the number plate in the city. */
function Licence() {
  return (
    <figure className="licence">
      <figcaption>
        <b>Pacifica Bay</b> Driver licence
      </figcaption>
      <img src="/portrait-896.webp" srcSet="/portrait-448.webp 448w, /portrait-896.webp 896w" sizes="(min-width: 640px) 200px, 40vw" width="896" height="1190" alt="Aayush Kumar" loading="lazy" decoding="async" />
      <dl>
        <div>
          <dt>Name</dt>
          <dd className="licence-name">Aayush Kumar</dd>
        </div>
        {FACTS.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <span className="licence-sign" aria-hidden="true">
        Aayush
      </span>
    </figure>
  )
}

export default function AboutBold() {
  return (
    <section id="about" className="scene">
      <SectionHead id="about" title="About" />
      <div className="column">
        {/* Brightens word by word as it scrolls into view. */}
        <ScrollRevealText
          as="div"
          className="manifesto"
          segments={[
            { text: "I study computer science and lead the OWASP chapter at" },
            { text: "NIE Mysore.", className: "text-accent" },
          ]}
        />
        <div className="about">
          <Reveal className="prose">
            <p>
              On <b>Translog</b>, one of the trickiest parts was telling a new request from a reply. A single email can look like either until you read the rest of the conversation.
            </p>
            <p>
              When I’m learning a song on guitar, I want to know its key and chords. That’s part of what I built <b>Beatzy</b> to do.
            </p>
          </Reveal>
          <Reveal>
            <Licence />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
