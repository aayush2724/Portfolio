import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Dices, Pipette, RotateCcw, X } from "lucide-react"
import { DUR, EASE } from "../context/ease"
import { CHOICES, COLORS, GROUNDS, LOOKS, NORMAL, PAINTS, accents, lookNamed, setLook, useLook } from "../lib/look"

const FACTORY = "#a8180c" // the red the car was photographed in
const LETTERS = { clash: '"Clash Display"', inter: "Inter", serif: '"Instrument Serif"', mono: '"JetBrains Mono"' }
const ROWS = [
  ["time", "Time of day"],
  ["weather", "Weather"],
  ["letters", "Letters"],
  ["corners", "Corners"],
  ["size", "Text size"],
  ["motion", "Motion"],
]
const any = (list) => list[Math.floor(Math.random() * list.length)]

/** A row of colours to pick from, with a last one for any colour at all. */
function Swatches({ id, title, colors, value, pick, fill = (c) => c, own }) {
  return (
    <fieldset>
      <legend>
        {title} <span>{colors[value] ?? "Your own"}</span>
      </legend>
      <div className="swatches">
        {Object.entries(colors).map(([key, name]) => (
          <label key={key} title={name}>
            <input type="radio" name={id} checked={value === key} onChange={() => pick(key)} aria-label={name} />
            <span style={{ background: fill(key) }} />
          </label>
        ))}
        {own && (
          <label title="Any color" className="own">
            <input type="color" value={value || FACTORY} onChange={(e) => pick(e.target.value)} aria-label={title + ": any color"} />
            <span data-on={!(value in colors)} style={value in colors ? undefined : { background: value }}>
              <Pipette size={16} strokeWidth={1.75} />
            </span>
          </label>
        )}
      </div>
    </fieldset>
  )
}

/** One ready-made look, as a small sheet of paper wearing it. */
function LookCard({ name, look }) {
  const mine = lookNamed(name), { accent } = accents(mine.color, mine.ground)
  return (
    <button type="button" aria-pressed={Object.keys(mine).every((key) => look[key] === mine[key])} onClick={() => setLook(mine)}>
      <span
        aria-hidden="true"
        className="look-sheet"
        style={{ background: `rgb(${GROUNDS[mine.ground][1]})`, color: mine.ground === "paper" ? "#1c1a15" : "#f5f2ea", fontFamily: LETTERS[mine.letters], borderRadius: { sharp: 2, soft: 8, round: 16 }[mine.corners] }}
      >
        Aa <i style={{ background: accent }} /> <i style={{ background: mine.paint || FACTORY }} />
      </span>
      {name}
    </button>
  )
}

/** Where visitors make the text version their own. It stands beside the page, which changes as they choose. */
export default function LookPanel() {
  const look = useLook()
  const [open, setOpen] = useState(false)
  const panel = useRef(null), opener = useRef(null)

  useEffect(() => {
    const show = () => {
      opener.current = document.activeElement
      setOpen((o) => !o)
    }
    window.addEventListener("open-look", show)
    return () => window.removeEventListener("open-look", show)
  }, [])
  useEffect(() => {
    if (!open) return undefined
    panel.current.focus({ preventScroll: true })
    const onKey = (e) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      opener.current?.focus?.({ preventScroll: true })
    }
  }, [open])

  function surprise() {
    const ground = any(Object.keys(GROUNDS))
    setLook({
      color: any(Object.keys(COLORS)),
      paint: any(Object.keys(PAINTS)),
      ground,
      time: ground === "paper" ? "day" : "night",
      weather: any(Object.keys(CHOICES.weather)),
      letters: any(Object.keys(CHOICES.letters)),
      corners: any(Object.keys(CHOICES.corners)),
    })
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-label="Customize the page"
          data-lenis-prevent=""
          className="look-panel"
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 32, transition: { duration: DUR.exit, ease: EASE.EXIT } }}
          transition={{ duration: DUR.sharp, ease: EASE.ENTER }}
        >
          <div className="sheet-top">
            <h2>Customize</h2>
            <button type="button" className="btn icon" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <div className="look-cards" role="group" aria-label="Ready-made looks">
            {Object.keys(LOOKS).map((name) => (
              <LookCard key={name} name={name} look={look} />
            ))}
          </div>
          <Swatches id="look-color" title="Page color" colors={COLORS} value={look.color} pick={(color) => setLook({ color })} own />
          <Swatches id="look-paint" title="Car paint" colors={PAINTS} value={look.paint} pick={(paint) => setLook({ paint })} fill={(c) => c || FACTORY} own />
          <Swatches
            id="look-ground"
            title="Background"
            colors={Object.fromEntries(Object.entries(GROUNDS).map(([key, [name]]) => [key, name]))}
            value={look.ground}
            pick={(ground) => setLook({ ground, time: ground === "paper" ? "day" : look.ground === "paper" ? "night" : look.time })}
            fill={(key) => `rgb(${GROUNDS[key][1]})`}
          />
          {ROWS.map(([key, title]) => (
            <fieldset key={key}>
              <legend>{title}</legend>
              <div className="segments">
                {Object.entries(CHOICES[key]).map(([value, name]) => (
                  <label key={value}>
                    <input type="radio" name={"look-" + key} checked={look[key] === value} onChange={() => setLook({ [key]: value })} />
                    <span style={key === "letters" ? { fontFamily: LETTERS[value] } : undefined}>{name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="look-foot">
            <button type="button" className="btn" onClick={surprise}>
              <Dices size={18} strokeWidth={1.75} /> Surprise me
            </button>
            <button type="button" className="btn" onClick={() => setLook(NORMAL)}>
              <RotateCcw size={18} strokeWidth={1.75} /> Back to normal
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
