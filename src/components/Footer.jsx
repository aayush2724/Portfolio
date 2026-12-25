import { useEffect, useState } from "react"
import { ArrowUp, CarFront } from "lucide-react"
import Shot from "./Shot"

const clock = () => new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Calcutta", hour: "2-digit", minute: "2-digit", second: "2-digit" })

/** The end of the page: the sun comes up over the bay while the visitor reads the small print. */
export default function Footer() {
  const [time, setTime] = useState(clock)
  useEffect(() => {
    const interval = setInterval(() => setTime(clock()), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <footer className="end">
      <Shot name="dawn" film="wide" once />
      <div className="ways column">
        <button type="button" className="btn big" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <ArrowUp size={18} strokeWidth={1.75} /> Back to top
        </button>
        <a href="/#world" className="btn go big">
          <CarFront size={18} strokeWidth={1.75} /> Drive the 3D city
        </a>
      </div>
      <p className="end-line column">
        <span>© {new Date().getFullYear()} Aayush Kumar</span>
        <span>Built with React, Vite, Framer Motion & Three.js</span>
        <a href="/privacy">Privacy</a>
        <span className="end-clock">
          <i className="dot" /> India {time}
        </span>
      </p>
    </footer>
  )
}
