import { useState } from "react"
import { ArrowUpRight, Check, Copy, Download } from "lucide-react"
import Reveal from "./Reveal"
import Shot from "./Shot"
import { PlaceTag } from "./SectionHead"
import { useIstClock } from "../context/useIstClock"

const EMAIL = "aayush2615@gmail.com"
const LINKS = [
  { name: "GitHub", url: "https://github.com/aayush2724" },
  { name: "LinkedIn", url: "https://linkedin.com/in/aayush2724" },
  { name: "Instagram", url: "https://instagram.com/aayussh.27" },
]

/** The lighthouse: one clear thing to do, and the particulars under it. */
export default function ContactBold() {
  const time = useIstClock()
  const [copyStatus, setCopyStatus] = useState("")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopyStatus("Copied")
    } catch {
      setCopyStatus("Select the email address above to copy it")
    }
    setTimeout(() => setCopyStatus(""), 3500)
  }
  return (
    <section id="contact" className="scene full" aria-labelledby="contact-title">
      <Shot name="contact" film="wide" />
      <Reveal className="column">
        <PlaceTag id="contact" />
        <h2 id="contact-title">Contact</h2>
        <a href={"mailto:" + EMAIL} className="email">
          {EMAIL}
          <svg className="ink-line" viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true">
            <path pathLength="1" d="M3 11 Q115 -1 391 5 Q404 6 382 8 L295 13" />
          </svg>
        </a>
        <div className="ways">
          <button type="button" className="btn go big" onClick={copy}>
            {copyStatus === "Copied" ? <Check size={18} strokeWidth={1.75} /> : <Copy size={18} strokeWidth={1.75} />}
            <span aria-live="polite">{copyStatus || "Copy email"}</span>
          </button>
          <a href="/resume.pdf" download="Aayush_Kumar_Resume.pdf" className="btn big">
            <Download size={18} strokeWidth={1.75} /> Download resume
          </a>
        </div>
        <dl className="particulars">
          <div>
            <dt>Open to</dt>
            <dd>Internships, full-time roles, freelance</dd>
          </div>
          <div>
            <dt>Based in</dt>
            <dd>Mysore, India · {time} IST</dd>
          </div>
          <div>
            <dt>Currently</dt>
            <dd>Backend & AI intern, HSH Technologies</dd>
          </div>
          <div>
            <dt>Elsewhere</dt>
            <dd>
              {LINKS.map((link) => (
                <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" className="quiet-link">
                  {link.name} <ArrowUpRight size={16} strokeWidth={1.75} />
                </a>
              ))}
            </dd>
          </div>
        </dl>
      </Reveal>
    </section>
  )
}
