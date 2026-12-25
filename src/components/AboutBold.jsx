import { LEETCODE_SOLVED } from "../data/stats"
import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import ScrollRevealText from "./ScrollRevealText"

const FACTS = [
  ["Studying", "3rd-year B.E. CSE (AI & ML), NIE Mysore, 9.3/10 CGPA"],
  ["Based in", "India · IST"],
  ["Open to", "Remote internships, freelance work and collaborations"],
  ["Into", "Guitar, DSA, system design, open source"],
  ["On repeat", "Stairway to Heaven, Led Zeppelin"],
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
            { text: "I ship software" },
            { text: "end to end,", className: "text-accent" },
            { text: "from the React screen you click to the Python service and the AI behind it." },
          ]}
        />
        <div className="about">
          <Reveal className="prose">
            <p>
              I’m Aayush, President of the OWASP NIE Student Chapter and a backend and AI builder. My experience includes two months of freelance
              work with Outlier AI, testing model performance and evaluating response quality.
            </p>
            <p>
              I’m currently building <b>Beatzy</b>, a music analysis SaaS that identifies tracks and works out their tempo, key, chords and mood. I
              recently shipped Auralis, an AI sales bot that reached the Innovac grand finale, and Kaki Harshita and I built LeadForge, a B2B lead
              pipeline that placed third at NIT Trichy. I like exploring unfamiliar codebases, testing new ideas with AI-native tools, and shipping
              quickly.
            </p>
            <p>
              Beyond code, you’ll find me playing <b>Stairway to Heaven</b> on my guitar or grinding <b>{LEETCODE_SOLVED}+ LeetCode problems</b> in
              C++.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <Licence />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
