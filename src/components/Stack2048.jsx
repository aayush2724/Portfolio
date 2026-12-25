import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { RotateCcw } from "lucide-react"
import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import { usePrefersReducedMotion } from "../context/motion"
import { LADDER, SIZE, WIN_LEVEL, canMove, maxLevel, move, newBoard, spawn, valueOf } from "../data/stack2048"

// Board geometry, in % of the board's width: SIZE cells with GAP between and around them.
const GAP = 2.6
const CELL = (100 - GAP * (SIZE + 1)) / SIZE
// A tile is CELL wide, so one step of (CELL + GAP) is this % of its own width.
const STEP = ((CELL + GAP) / CELL) * 100

/** From a street at night to the sun over the bay. The first six carry light letters, the rest dark ones. */
const STYLE = [null, "#232831", "#2c3442", "#3a4560", "#55508a", "#7c5aa0", "#a04f86", "#dd5f6b", "#f0774a", "#ffa03a", "#ffc24a", "#ffe39a"].map(
  (bg, level) => bg && { background: bg, color: level < 7 ? "#f5f2ea" : "#1a1204" },
)

const KEYS = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down",
}

const BEST_KEY = "stack2048.best"
const TOP_KEY = "stack2048.top"

// Storage can throw (private mode, blocked site data) — the game works without it.
const readNum = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}
const writeNum = (key, n) => {
  try {
    localStorage.setItem(key, String(n))
  } catch {
    /* best score just won't persist */
  }
}

/** Shrink long names so "LangChain" fits the tile that "JS" fills. */
const fontFor = (name) => (name.length <= 3 ? 5.6 : name.length <= 5 ? 4.4 : name.length <= 7 ? 3.4 : 2.8)

/**
 * "Stack 2048" — 2048 where each merge climbs the stack I build with, from
 * HTML to Shipped. Rules live in src/data/stack2048.js; this is the board.
 *
 * Arrow keys / WASD only steer the game while the board is hovered or focused,
 * so they never hijack page scrolling; on touch the board takes swipes.
 */
export default function Stack2048() {
  const nextId = useRef(0)
  const id = useCallback(() => ++nextId.current, [])
  const [game, setGame] = useState(() => ({
    tiles: newBoard(id),
    score: 0,
    gained: null, // { key, points } for the floating "+n"
    won: false,
    keepGoing: false,
  }))
  const [best, setBest] = useState(() => readNum(BEST_KEY))
  const [top, setTop] = useState(() => readNum(TOP_KEY))
  const [announce, setAnnounce] = useState("")
  const boardRef = useRef(null)
  const hovered = useRef(false)
  const swipe = useRef(null)
  const reduce = usePrefersReducedMotion()

  const live = game.tiles.filter((t) => !t.dying)
  const level = maxLevel(game.tiles)
  const over = !canMove(game.tiles)
  const paused = over || (game.won && !game.keepGoing)

  const act = useCallback(
    (dir) => {
      setGame((prev) => {
        if (!canMove(prev.tiles) || (prev.won && !prev.keepGoing)) return prev
        const { tiles, moved, gained } = move(prev.tiles, dir)
        if (!moved) return prev
        const next = spawn(tiles, id)
        return {
          ...prev,
          tiles: next,
          score: prev.score + gained,
          gained: gained ? { key: next.length + prev.score, points: gained } : prev.gained,
          won: prev.won || maxLevel(next) >= WIN_LEVEL,
        }
      })
    },
    [id],
  )

  // Absorbed tiles slide into their partner, then leave.
  useEffect(() => {
    if (!game.tiles.some((t) => t.dying)) return
    const t = setTimeout(() => setGame((g) => ({ ...g, tiles: g.tiles.filter((x) => !x.dying) })), 140)
    return () => clearTimeout(t)
  }, [game.tiles])

  // Best score and furthest tile ever reached persist across visits.
  useEffect(() => {
    if (game.score > best) {
      setBest(game.score)
      writeNum(BEST_KEY, game.score)
    }
    if (level > top) {
      setTop(level)
      writeNum(TOP_KEY, level)
      if (level > 2) setAnnounce(`Unlocked ${LADDER[level].name}.`)
    }
  }, [game.score, level, best, top])

  useEffect(() => {
    if (over) setAnnounce(`No moves left. Final score ${game.score}.`)
    else if (game.won && !game.keepGoing) setAnnounce("Shipped! You reached the top of the stack.")
  }, [over, game.won, game.keepGoing, game.score])

  useEffect(() => {
    const onKey = (e) => {
      const dir = KEYS[e.key]
      if (!dir || e.metaKey || e.ctrlKey || e.altKey) return
      const focused = boardRef.current && boardRef.current === document.activeElement
      if (!focused && !hovered.current) return
      e.preventDefault()
      act(dir)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [act])

  const onPointerDown = (e) => {
    swipe.current = { x: e.clientX, y: e.clientY }
    boardRef.current?.focus({ preventScroll: true })
  }
  const onPointerUp = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up")
  }

  const restart = () => {
    setGame({ tiles: newBoard(id), score: 0, gained: null, won: false, keepGoing: false })
    setAnnounce("New game.")
    boardRef.current?.focus({ preventScroll: true })
  }

  const slide = reduce ? { duration: 0 } : { type: "tween", ease: "easeOut", duration: 0.12 }

  return (
    <section id="play" className="scene">
      <SectionHead id="play" title="Ship it" aside="2048, but every merge climbs the stack I build with, from HTML all the way to Shipped. Hover the board and use the arrow keys, or swipe." />
      <div className="column">
        <Reveal>
          <div className="game">
            <div>
              <div className="game-top">
                <Score label="Score" value={game.score} gained={game.gained} />
                <Score label="Best" value={best} />
                <button type="button" onClick={restart} className="btn">
                  <RotateCcw size={18} strokeWidth={1.75} /> New game
                </button>
              </div>

              <div
                ref={boardRef}
                // Focusable so keyboard users can play: the board is the control.
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                role="application"
                aria-label="Stack 2048 board. Use the arrow keys to slide the tiles."
                aria-describedby="stack2048-status"
                data-lenis-prevent
                onMouseEnter={() => (hovered.current = true)}
                onMouseLeave={() => (hovered.current = false)}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => (swipe.current = null)}
                className="game-board"
              >
                {/* Empty slots */}
                {Array.from({ length: SIZE * SIZE }, (_, i) => (
                  <div
                    key={i}
                    className="game-slot"
                    style={{
                      left: `${GAP + (i % SIZE) * (CELL + GAP)}%`,
                      top: `${GAP + Math.floor(i / SIZE) * (CELL + GAP)}%`,
                      width: `${CELL}%`,
                      height: `${CELL}%`,
                    }}
                  />
                ))}

                {/* Tiles */}
                {game.tiles.map((t) => {
                  const s = STYLE[t.level] ?? STYLE[WIN_LEVEL]
                  const name = LADDER[t.level]?.name ?? "Shipped"
                  return (
                    <motion.div
                      key={t.id}
                      initial={t.isNew && !reduce ? { scale: 0, x: `${t.c * STEP}%`, y: `${t.r * STEP}%` } : false}
                      animate={{ scale: 1, x: `${t.c * STEP}%`, y: `${t.r * STEP}%` }}
                      transition={t.isNew ? { ...slide, delay: reduce ? 0 : 0.1 } : slide}
                      className="absolute"
                      style={{ left: `${GAP}%`, top: `${GAP}%`, width: `${CELL}%`, height: `${CELL}%`, zIndex: t.dying ? 1 : 2 }}
                    >
                      <motion.div
                        key={t.level}
                        initial={t.merged && !reduce ? { scale: 1.18 } : false}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 18 }}
                        className="game-tile"
                        style={s}
                      >
                        <small>{valueOf(t.level)}</small>
                        <b style={{ fontSize: `${fontFor(name)}cqw` }}>{name}</b>
                      </motion.div>
                    </motion.div>
                  )
                })}

                {/* Win / game over */}
                <AnimatePresence>
                  {paused && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="game-over"
                    >
                      <h3>{over ? "Build failed" : "Shipped"}</h3>
                      <p>
                        {over
                          ? `No moves left. You got as far as ${LADDER[level]?.name ?? "Shipped"} with ${game.score.toLocaleString()} points.`
                          : "You merged your way to production. Keep going for a higher score?"}
                      </p>
                      <div className="ways">
                        {!over && (
                          <button
                            type="button"
                            onClick={() => {
                              setGame((g) => ({ ...g, keepGoing: true }))
                              boardRef.current?.focus({ preventScroll: true })
                            }}
                            className="btn"
                          >
                            Keep going
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={restart}
                          className="btn go"
                        >
                          {over ? "Try again" : "New game"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <p id="stack2048-status" role="status" aria-live="polite" className="sr-only">
                {announce} Highest tile: {LADDER[level]?.name}. {live.length} tiles on the board.
              </p>
            </div>

            {/* The ladder: what you've unlocked, and a teaser of what's next */}
            <div className="panel game-ladder">
              <h3>Your stack</h3>
              <p className="muted">
                {top >= WIN_LEVEL
                  ? "You've shipped. Now chase the high score."
                  : `${Math.max(top, 1)} of ${WIN_LEVEL} unlocked. Merge two ${LADDER[Math.max(top, 1)].name} tiles to find out what's next.`}
              </p>
              <ol>
                {LADDER.slice(1).map((step, i) => {
                  const lvl = i + 1
                  const unlocked = lvl <= Math.max(top, level)
                  const isNext = lvl === Math.max(top, level) + 1
                  return (
                    <li key={step.name} data-state={unlocked ? "open" : isNext ? "next" : undefined}>
                      <i aria-hidden="true" style={unlocked ? STYLE[lvl] : undefined} />
                      {unlocked ? step.name : isNext ? "Next" : "Locked"}
                      <span>{valueOf(lvl)}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function Score({ label, value, gained }) {
  return (
    <div className="game-score">
      <small>{label}</small>
      <strong>{value.toLocaleString("en-US")}</strong>
      <AnimatePresence>
        {gained && (
          <motion.span key={gained.key} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -28 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden="true">
            +{gained.points}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}
