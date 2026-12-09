import { useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { usePrefersReducedMotion } from "../context/motion"
import SoundToggle from "./SoundToggle"
import useFocusTrap from "../context/useFocusTrap"
import { EASE, DUR } from "../context/ease"
import { sceneNumber } from "./SectionHead"

const SOCIALS = [
  { label: "GitHub", url: "https://github.com/aayush2724" },
  { label: "LinkedIn", url: "https://linkedin.com/in/aayush2724" },
  { label: "Instagram", url: "https://instagram.com/aayussh.27" },
]

/**
 * Full-screen menu: a dark panel wipes down over the page, then the links rise
 * out of overflow-hidden clips one by one — the theatre-curtain register.
 * Numbered like an index, socials and email pinned to the bottom edge.
 *
 * Scroll is frozen while open (Lenis pause + overflow lock) so the page can't
 * drift behind the panel.
 */
export default function MenuOverlay({ open, onClose, links, activeSection }) {
  const reduced = usePrefersReducedMotion()
  const panelRef = useRef(null)

  // Focus moves into the panel on open, cycles inside it, and returns to the
  // hamburger on close.
  useFocusTrap(panelRef, open)

  // Escape closes; scroll locks while open.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    window.__lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      window.__lenis?.start()
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="site-menu"
          tabIndex={-1}
          initial={reduced ? { opacity: 0 } : { y: "-100%" }}
          animate={reduced ? { opacity: 1 } : { y: 0 }}
          exit={reduced ? { opacity: 0 } : { y: "-100%" }}
          transition={{ duration: DUR.wipe, ease: EASE.WIPE }}
          className="fixed inset-0 z-[70] flex flex-col overflow-y-auto outline-none"
          style={{ background: "var(--bg)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          {/* Faint accent bloom, top-right — depth without a repaint cost */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 40% at 85% 0%, rgb(var(--accent-rgb) / 0.07), transparent 70%)",
            }}
          />

          {/* Top bar */}
          <div className="flex items-center justify-between px-6 md:px-16 py-4">
            <span className="font-display font-bold text-xl" style={{ color: "var(--fg)" }}>
              Aayush
            </span>
            <div className="ml-auto mr-4"><SoundToggle labelled /></div>
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="relative w-9 h-9 flex items-center justify-center transition-colors hover:text-[var(--accent)]"
              style={{ color: "var(--fg)" }}
            >
              <span className="absolute w-5 h-0.5 rounded-full rotate-45" style={{ background: "currentColor" }} />
              <span className="absolute w-5 h-0.5 rounded-full -rotate-45" style={{ background: "currentColor" }} />
            </button>
          </div>

          {/* Links */}
          {/* Thirteen scenes: one column on phones, a two-column spread from
              md (filled top-to-bottom), type sized off the viewport height so
              the whole contents fits a 768px-tall laptop without scrolling. */}
          <nav className="flex-1 shrink-0 flex flex-col justify-center px-6 md:px-16 md:grid md:grid-flow-col md:grid-cols-2 md:grid-rows-[repeat(7,auto)] md:content-center md:gap-x-16">
            {links.map((l, i) => (
              <div key={l.label} className="overflow-hidden">
                <motion.a
                  href={l.href}
                  onClick={onClose}
                  initial={reduced ? { opacity: 0 } : { y: "110%" }}
                  animate={reduced ? { opacity: 1 } : { y: 0 }}
                  exit={reduced ? { opacity: 0 } : { y: "110%", transition: { duration: DUR.exit, ease: EASE.EXIT } }}
                  transition={{ duration: 0.7, delay: 0.15 + i * 0.06, ease: EASE.ENTER }}
                  className="group flex items-baseline gap-4 md:gap-6 font-display uppercase leading-[1.08] text-[clamp(1.375rem,min(8.5vw,5.2vh),3rem)] md:text-[clamp(2.25rem,8vh,4.5rem)] transition-colors duration-300"
                  style={{
                    color: activeSection === l.href ? "var(--accent)" : "var(--fg)",
                  }}
                >
                  <span
                    className="font-mono text-xs md:text-sm tracking-widest transition-colors duration-300 group-hover:text-[var(--accent)]"
                    style={{ color: "var(--muted)" }}
                  >
                    {/* The section's scene number, same as its header rail and the HUD */}
                    {sceneNumber(l.href.slice(1)) || String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="transition-transform duration-300 group-hover:translate-x-3 group-hover:text-[var(--accent)]">
                    {l.label}
                  </span>
                </motion.a>
              </div>
            ))}
          </nav>

          {/* Bottom edge: socials + email */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: DUR.exit } }}
            transition={{ duration: DUR.enter, delay: 0.15 + links.length * 0.06, ease: EASE.ENTER }}
            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-6 md:px-16 py-6 border-t"
            style={{ borderColor: "var(--line)" }}
          >
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs uppercase tracking-widest link-underline transition-colors hover:text-[var(--accent)]"
                  style={{ color: "var(--muted)" }}
                >
                  {s.label}
                </a>
              ))}
            </div>
            <a
              href="mailto:aayush2615@gmail.com"
              className="font-mono text-xs tracking-widest transition-colors hover:text-[var(--accent)]"
              style={{ color: "var(--muted)" }}
            >
              aayush2615@gmail.com
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
