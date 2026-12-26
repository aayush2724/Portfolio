import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Palette, X } from "lucide-react"
import Shot from "./Shot"
import { PortfolioTools } from "./HeroBold"
import SoundToggle from "./SoundToggle"
import useFocusTrap from "../context/useFocusTrap"
import { DUR, EASE } from "../context/ease"
import { BLOG, SECTIONS } from "../data/places"

const SOCIALS = [
  { label: "GitHub", url: "https://github.com/aayush2724" },
  { label: "LinkedIn", url: "https://linkedin.com/in/aayush2724" },
  { label: "Instagram", url: "https://instagram.com/aayussh.27" },
]
const LINKS = [...SECTIONS, BLOG]
const shotFor = (id) => (id === "hq" ? "map" : LINKS.some((s) => s.id === id && s.place) ? id : "bridge")

/** The picture behind the menu. A new one fades in over the last once it has loaded. */
function Backdrop({ name }) {
  const [shots, setShots] = useState([{ name, loaded: false }])
  useEffect(() => {
    setShots((list) => (list.at(-1).name === name ? list : [...list.filter((s) => s.loaded).slice(-1), { name, loaded: false }]))
  }, [name])
  return (
    <div className="site-menu-shots" aria-hidden="true">
      {shots.map((shot) => (
        <Shot
          key={shot.name}
          name={shot.name}
          eager
          className={shot.loaded ? "loaded" : ""}
          onLoad={() => setShots((list) => list.map((s) => (s === shot ? { ...s, loaded: true } : s)))}
        />
      ))}
    </div>
  )
}

/** The game's main menu: every section, over the picture of the place it stands for. The page behind it holds still. */
export default function MenuOverlay({ open, onClose, active }) {
  const panel = useRef(null)
  const [shown, setShown] = useState(active)

  // Focus moves into the panel, cycles inside it and returns to the menu button.
  useFocusTrap(panel, open)
  useEffect(() => {
    if (!open) return
    setShown(active)
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    window.__lenis?.stop()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      window.__lenis?.start()
      document.body.style.overflow = overflow
    }
    // `active` only picks the picture the menu opens on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panel}
          id="site-menu"
          className="site-menu"
          data-lenis-prevent=""
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: DUR.sharp } }}
          transition={{ duration: DUR.exit, ease: EASE.SHARP }}
        >
          <Backdrop name={shotFor(shown)} />
          <div className="site-menu-bar">
            <span className="wordmark">
              Aayush<i>.</i>
            </span>
            <SoundToggle labelled className="btn" />
            <button
              type="button"
              className="btn"
              aria-label="Customize"
              onClick={() => {
                onClose()
                window.dispatchEvent(new Event("open-look"))
              }}
            >
              <Palette size={18} strokeWidth={1.75} /> <span>Customize</span>
            </button>
            <button type="button" className="btn icon" onClick={onClose} aria-label="Close menu">
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <PortfolioTools onClose={onClose} />
          <nav aria-label="Sections">
            <ol>
              {LINKS.map(({ id, label, place }) => (
                <li key={id}>
                  <a
                    href={id === "blog" ? "/blog" : "#" + id}
                    aria-current={active === id ? "location" : undefined}
                    onClick={onClose}
                    onFocus={() => setShown(id)}
                    onMouseEnter={() => setShown(id)}
                  >
                    {label} {place && <small>{place}</small>}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="site-menu-foot">
            <div>
              {SOCIALS.map((s) => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
            </div>
            <a href="mailto:aayush2615@gmail.com">aayush2615@gmail.com</a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
