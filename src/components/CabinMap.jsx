import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { motion, useInView, useScroll, useTransform } from "framer-motion"
import ErrorBoundary from "./ErrorBoundary"
import { HOTSPOTS } from "../three/stations"

const canHostRoom = () =>
  typeof window !== "undefined" &&
  typeof WebGL2RenderingContext !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches

function DoorList() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {HOTSPOTS.map((h) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            className="flex flex-col gap-1 rounded-2xl border px-4 py-3 transition-colors hover:border-accent"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <span className="font-display text-base">{h.label}</span>
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
              {h.hint}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * The door rail: every page as a chip in one row that scrolls sideways.
 * `facing` is the door the camera is looking at; its chip is lit and kept in
 * view (horizontal scroll only, so the page never jumps). A tap hands the
 * door to the room when it is up, and falls back to the plain anchor jump
 * otherwise.
 */
function DoorRail({ facing, onGo }) {
  const rail = useRef(null)

  useEffect(() => {
    const el = rail.current
    const chip = facing && el?.querySelector(`[data-door="${facing}"]`)
    if (!el || !chip) return
    const left = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2
    el.scrollTo({ left: Math.max(0, left), behavior: "smooth" })
  }, [facing])

  return (
    <nav aria-label="Doors" className="hq-doors">
      <ul
        ref={rail}
        className="scrollbar-hide relative flex snap-x gap-2 overflow-x-auto px-6 pb-1 md:px-0"
        style={{ scrollPaddingInline: 24 }}
      >
        {HOTSPOTS.map((h) => {
          const lit = facing === h.id
          return (
            <li key={h.id} className="shrink-0 snap-start">
              <a
                href={`#${h.id}`}
                data-door={h.id}
                aria-current={lit ? "location" : undefined}
                onClick={(e) => {
                  if (onGo(h.id)) e.preventDefault()
                }}
                className="flex items-center gap-2.5 rounded-full border py-2 pl-2.5 pr-4 transition-colors duration-300"
                style={{
                  borderColor: lit ? "var(--accent)" : "var(--line)",
                  background: lit ? "var(--yellow)" : "var(--surface)",
                }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-colors duration-300"
                  style={{
                    background: lit ? "var(--accent)" : "var(--muted)",
                    boxShadow: lit ? "0 0 10px 2px rgb(var(--accent-rgb) / 0.45)" : "none",
                  }}
                />
                <span className="flex flex-col leading-tight">
                  <span
                    className="font-mono text-[10px] uppercase tracking-[0.2em] transition-colors duration-300"
                    style={{ color: lit ? "var(--accent)" : "var(--fg)" }}
                  >
                    {h.label}
                  </span>
                  <span className="whitespace-nowrap text-[11px]" style={{ color: "var(--muted)" }}>
                    {h.hint}
                  </span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default function CabinMap() {
  const api = useRef(null)
  const facingRef = useRef(null)
  const pressing = useRef(false)
  const [Stage, setStage] = useState(null)
  const [failed, setFailed] = useState(false)
  const section = useRef(null)
  const wanted = useInView(section, { once: true, margin: "200px" })
  const [facing, setFacing] = useState(null)
  const [touched, setTouched] = useState(false)
  const roomable = useMemo(canHostRoom, [])

  useEffect(() => {
    if (!wanted || !roomable || Stage || failed) return
    let alive = true
    import("./CinemaStage")
      .then((m) => alive && setStage(() => m.default))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [wanted, roomable, Stage, failed])

  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] })
  const scale = useTransform(scrollYProgress, [0, 0.34, 0.66, 1], [0.76, 1, 1, 0.82])
  const opacity = useTransform(scrollYProgress, [0, 0.27, 0.73, 1], [0.2, 1, 1, 0.2])
  const immersive = roomable && !failed

  // The door in view changed. While a finger is on the room (a swipe), a
  // tick marks the moment the next door comes round; silent otherwise.
  const onFacing = useCallback((id) => {
    const prev = facingRef.current
    facingRef.current = id
    if (id && prev && id !== prev && pressing.current) navigator.vibrate?.(8)
    setFacing(id)
  }, [])

  // A chip tap goes through the room when it is up (the camera flies to the
  // door, then the page lands there); before that it is a plain anchor.
  const go = useCallback((id) => {
    if (!api.current) return false
    api.current.go(id)
    return true
  }, [])

  return (
    <section ref={section} id="hq" className={immersive ? "hq-scroll" : "relative px-6 py-16 md:px-16"} aria-label="Aayush HQ">
      <motion.div className={immersive ? "hq-popup" : "mx-auto max-w-4xl"} style={immersive ? { scale, opacity } : undefined}>
        {wanted && !failed && Stage ? (
          <>
            <div
              className="hq-room relative h-full w-full overflow-hidden"
              onPointerDownCapture={() => {
                pressing.current = true
                setTouched(true)
              }}
              onPointerUpCapture={() => (pressing.current = false)}
              onPointerCancelCapture={() => (pressing.current = false)}
              onPointerLeave={() => (pressing.current = false)}
            >
              <ErrorBoundary fallback={<DoorList />}>
                <Stage mode="room" ref={api} onFacing={onFacing} />
              </ErrorBoundary>
              <p className="hq-hint" style={{ opacity: touched ? 0 : 1 }}>
                Drag to look around or select a marker
              </p>
            </div>
            <DoorRail facing={facing} onGo={go} />
          </>
        ) : (
          <>
            <div className="mx-auto w-full max-w-4xl px-6">
              <h2 className="mb-4 font-display text-2xl">Aayush HQ</h2>
              {wanted && immersive && <p role="status">Opening the room…</p>}
              <DoorList />
            </div>
          </>
        )}
      </motion.div>
    </section>
  )
}
