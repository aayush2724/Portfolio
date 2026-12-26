import { useTopbar } from "../context/useTopbar"
import { useState } from "react"
import { Menu, Palette, FileDown } from "lucide-react"
import { useScene } from "../context/useScene"
import { MusicToggle } from "./Playlist"
import MenuOverlay from "./MenuOverlay"
import { SECTIONS } from "../data/places"

const PRIMARY = ["projects", "about", "stats", "journey", "contact"].map((id) => SECTIONS.find((s) => s.id === id))

export default function Navbar() {
  const hidden = useTopbar()
  const active = useScene(true)
  const [open, setOpen] = useState(false)
  return (
    <>
      <nav aria-label="Primary" className="topbar" data-hidden={hidden && !open}>
        <div className="brand-music">
          <a href="#hero" aria-label="Aayush Kumar, back to the top" className="wordmark">
            Aayush<i>.</i>
          </a>
          <MusicToggle />
        </div>
        <div className="topbar-links">
          {PRIMARY.map(({ id, label }) => (
            <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>
              {label}
            </a>
          ))}
          <a href="/blog">Blog</a>
        </div>
        <div className="topbar-end">
          <button type="button" className="btn" onClick={() => window.dispatchEvent(new Event("open-look"))} aria-label="Customize" title="Change how this page looks">
            <Palette size={18} strokeWidth={1.75} /> <span>Customize</span>
          </button>
          <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="btn resume-link" aria-label="Resume" title="Resume">
            <FileDown size={18} /> <span>Resume</span>
          </a>
          <button type="button" className="btn icon" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="site-menu">
            <Menu size={20} strokeWidth={1.75} />
          </button>
        </div>
      </nav>
      <MenuOverlay open={open} onClose={() => setOpen(false)} active={active} />
    </>
  )
}
