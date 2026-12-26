import { useIstClock } from "../context/useIstClock"
import { ArrowUp, CarFront } from "lucide-react"
import ReadingCat from "./ReadingCat"
import Shot from "./Shot"

export default function Footer() {
  const time = useIstClock()
  return (
    <footer className="end">
      <Shot name="dawn" film="wide" once />
      <div className="column">
        <p className="end-note">Thanks for riding <em>along.</em></p>
        <div className="ways">
          <a href="/#world" className="btn go">
            <CarFront size={18} /> Drive the 3D city
          </a>
          <a className="quiet-link" href="#hero">
            Back to top <ArrowUp size={17} />
          </a>
        </div>
        <nav className="end-links" aria-label="Footer">
          <a href="#projects">Projects</a>
          <a href="/blog">Blog <ReadingCat /></a>
          <a href="/resume.pdf" download="Aayush_Kumar_Resume.pdf">Resume</a>
          <a href="/privacy">Privacy</a>
        </nav>
        <div className="end-line">
          <span>© {new Date().getFullYear()} Aayush Kumar</span>
          <span className="end-clock"><i className="dot" /> Mysore · {time} IST</span>
        </div>
      </div>
    </footer>
  )
}
