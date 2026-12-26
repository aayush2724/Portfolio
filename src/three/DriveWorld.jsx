import { useEffect, useRef, useState } from "react"
import { MathUtils, Vector3, WebGLRenderer } from "three"
import Game, { Stopped } from "../world/play/game"
import { TIERS } from "../world/engine"
import { pickLevel } from "../world/level"
import { usePrefersReducedMotion } from "../context/motion"
import { destinations, nearby, services, stars, stops } from "./drive"

const PLACES = [...destinations, ...services].map((s) => ({ ...s, big: Boolean(s.question) || services.includes(s) }))
const LABELS = 6
/** Shop signs are painted while the city is built, so their letters have to be there first. */
const FONTS = ["800 20px Inter", "300 20px Inter", "400 20px 'Instrument Serif'", "700 20px 'JetBrains Mono'"]
const lettering = () => Promise.race([Promise.allSettled(FONTS.map((f) => document.fonts?.load(f))), new Promise((go) => setTimeout(go, 2500))])
const spot = new Vector3()
const lean = { antialias: false, depth: false, stencil: false }
const lowPower = { ...lean, powerPreference: "low-power" }

/** Connects the page to the game: hands it what the page knows, and tells the page what happened in the street. */
export default function DriveWorld(props) {
  const { level, near, driver, open, parked, vessel, playing, garage, paused } = props
  const holder = useRef(), speech = useRef(), labels = useRef([])
  const latest = useRef()
  latest.current = props
  const [error, setError] = useState(null), [run, setRun] = useState(0), losses = useRef([])
  const still = usePrefersReducedMotion()
  const calm = useRef()
  calm.current = still

  useEffect(() => {
    const box = holder.current, handle = latest.current.game
    let canvas, watch, retry, detail
    let alive = true, id = 0, last = 0, pixelWidth = 0, pixelHeight = 0, turn = 0, tick = 0, goal = null, wide = 0, high = 0, renderer, game, tier
    latest.current.onLoad?.(0)
    const fail = (reason) => { if (alive && !(reason instanceof Stopped)) setError(reason) }
    const size = () => {
      const { clientWidth: w, clientHeight: h } = box, dpr = Math.min(window.devicePixelRatio || 1, 2), k = dpr * Math.min(1, Math.sqrt(TIERS[tier].most / Math.max(1, w * h * dpr * dpr)))
      if (!w || !h) return
      const width = Math.round(w * k), height = Math.round(h * k)
      wide = w
      high = h
      if (width === pixelWidth && height === pixelHeight) return
      pixelWidth = width
      pixelHeight = height
      for (const el of labels.current) el.text = "" // measure them again
      renderer.setSize(width, height, false)
      game.setSize(width, height)
    }

    /** Puts a page element over a point in the world. */
    const pin = (el, x, y, z) => {
      spot.set(x, y, z).project(game.engine.camera)
      const on = spot.z < 1 && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.1
      el.style.visibility = on ? "visible" : "hidden"
      if (!on) return
      // Asking for a size makes the browser lay out the whole page, so it is asked once per text. All digits are equally wide.
      const text = el.textContent.replace(/\d/g, "0")
      if (el.text !== text) Object.assign(el, { text, half: el.offsetWidth / 2 + 8 })
      // The whole bubble stays on the screen, even when the person is at its edge.
      const left = MathUtils.clamp((spot.x * 0.5 + 0.5) * wide, el.half, Math.max(el.half, wide - el.half))
      el.style.transform = `translate(${left.toFixed(1)}px,${((0.5 - spot.y * 0.5) * high).toFixed(1)}px) translate(-50%,-100%)`
    }

    let nextScan = 0
    const signs = (p, at, now) => {
      if (!p.playing || p.garage || p.paused || p.near || p.race) {
        if (nextScan) for (const el of labels.current) el.hidden = true
        nextScan = 0
        return
      }
      // Refresh nearby stops ten times a second, but track the camera every frame.
      if (now >= nextScan) {
        nextScan = now + 100
        const wanted = new Map()
        for (const s of PLACES) {
          const d = Math.hypot(s.x - at.x, s.z - at.z)
          if (d < (s.big ? 150 : 42)) wanted.set(s, d)
        }
        const nearest = new Map([...wanted].sort((a, b) => a[1] - b[1]).slice(0, LABELS))
        for (const el of labels.current) if (el.stop && !nearest.has(el.stop)) el.stop = null
        for (const s of nearest.keys())
          if (!labels.current.some((el) => el.stop === s)) {
            const el = labels.current.find((l) => !l.stop)
            el.stop = s
            el.firstChild.textContent = s.question ? s.name : s.place
          }
        for (const el of labels.current) {
          if (el.hidden === Boolean(el.stop)) el.hidden = !el.stop
          if (!el.stop) continue
          const far = `${Math.round(nearest.get(el.stop))} m`
          if (el.lastChild.textContent !== far) el.lastChild.textContent = far
        }
      }
      for (const el of labels.current) if (el.stop) pin(el, el.stop.x, el.stop.big ? 4.4 : 3, el.stop.z)
    }

    const frame = (now) => {
      id = requestAnimationFrame(frame)
      if (document.hidden) { last = 0; return }
      const p = latest.current, dt = Math.min(1, (now - (last || now)) / 1000), at = p.car.current
      last = now
      if (p.garage && !calm.current) p.turntable.current += dt * 0.1
      turn = p.garage ? (calm.current ? p.turntable.current : MathUtils.damp(turn, p.turntable.current, 9, dt)) : p.turntable.current
      // Without a chosen destination the way leads to the nearest unfinished stop.
      if (tick++ % 30 === 0 || p.goal) goal = p.goal || stops.filter((s) => !p.found.includes(s.name)).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0] || null
      const gauge = game.step(dt, { ...p, found: p.done, goal, turn, still: calm.current })
      gauge.goal = goal
      if (p.playing && !p.garage && !p.paused) {
        const here = p.vessel || p.race ? undefined : nearby(at)
        if (here !== p.near) p.setNear(here)
        if (here && here === p.goal) p.arrive?.()
        const reach = p.vessel ? 5 : p.parked ? 1.6 : 3
        stars.forEach((s, i) => { if (!p.done.has(i) && Math.hypot(s.x - at.x, s.z - at.z) < reach && Math.abs(s.y - (at.y ?? 0)) < 5) p.collect(i) })
      }
      signs(p, at, now)
      if (speech.current && p.near) pin(speech.current, p.near.door.x, 2.25, p.near.door.z)
      if (!p.paused) p.onFrame?.(gauge)
    }

    // Phones take the graphics memory back from a page in the background. The city is built again once someone looks,
    // on Low if that happens twice within three minutes. After a third time it is not going to work.
    let gone = false
    const again = () => {
      if (document.hidden) return
      document.removeEventListener("visibilitychange", again)
      if (alive) setRun((n) => n + 1)
    }
    const lost = () => {
      if (gone || !alive) return
      gone = true
      cancelAnimationFrame(id)
      const now = performance.now()
      losses.current = [...losses.current.filter((t) => now - t < 180000), now]
      if (losses.current.length > 2) return fail(new Error("webgl-reset"))
      document.addEventListener("visibilitychange", again)
      again()
    }
    const low = level === "low" || losses.current.length > 1
    const profiles = low ? [lowPower, undefined, lean] : [lean, undefined, lowPower]
    let index = 0
    const start = async () => {
      if (document.hidden) {
        document.addEventListener("visibilitychange", start, { once: true })
        return
      }
      // A failed canvas can stay unusable. Give the GPU time to recover and try browser defaults on a fresh one.
      canvas = document.createElement("canvas")
      canvas.width = canvas.height = 1
      const report = (event) => { if (event.statusMessage) detail = event.statusMessage }
      canvas.addEventListener("webglcontextcreationerror", report)
      let context
      try {
        context = profiles[index] ? canvas.getContext("webgl2", profiles[index]) : canvas.getContext("webgl2")
      } catch (reason) {
        detail = reason?.message || String(reason)
      }
      canvas.removeEventListener("webglcontextcreationerror", report)
      if (!context || context.isContextLost()) {
        if (context) detail = "WebGL 2 lost its context during creation."
        if (index + 1 < profiles.length) {
          index++
          retry = setTimeout(start, index === 1 ? 250 : 1000)
          return
        }
        return fail(new Error("webgl-disabled", { cause: detail || "The browser returned no WebGL 2 context." }))
      }
      box.insertBefore(canvas, box.firstChild)
      canvas.addEventListener("webglcontextlost", lost)
      try {
        renderer = new WebGLRenderer({ canvas, context })
        if (!["EXT_color_buffer_float", "EXT_color_buffer_half_float"].some((x) => renderer.extensions.has(x))) throw new Error("webgl-color")
        tier = low ? "low" : level
        if (tier === "auto") tier = index > 0 || losses.current.length ? "low" : pickLevel(renderer)
        game = new Game(renderer, tier, { places: PLACES, stars })
        if (calm.current) game.engine.pipeline.options.blur = false
        size()
        watch = new ResizeObserver(size)
        watch.observe(box)
        await lettering()
        if (!alive || gone) return
        await game.load((share, what) => alive && !gone && latest.current.onLoad?.(share, what), () => alive && !gone, latest.current.driver.ride)
        if (!alive || gone) return
        handle.current = game
        latest.current.onLoad?.(1)
        id = requestAnimationFrame(frame)
      } catch (reason) {
        if (!alive || gone) return
        if (context.isContextLost()) return lost()
        if (!renderer) context.getExtension("WEBGL_lose_context")?.loseContext()
        fail(reason)
      }
    }
    start()
    return () => {
      alive = false
      handle.current = null
      clearTimeout(retry)
      cancelAnimationFrame(id)
      document.removeEventListener("visibilitychange", start)
      document.removeEventListener("visibilitychange", again)
      watch?.disconnect()
      canvas?.removeEventListener("webglcontextlost", lost)
      game?.dispose()
      renderer?.dispose()
      renderer?.forceContextLoss()
      canvas?.remove()
    }
  }, [level, run])

  if (error) throw error // the page shows its text version instead
  const talking = playing && !garage && !paused && near && !vessel && !(parked && near.name === "Marina")
  return (
    <div className="stage" ref={holder}>
      {Array.from({ length: LABELS }, (_, i) => (
        <button key={i} className="pin" hidden tabIndex={-1} ref={(el) => { if (el) labels.current[i] = el }} onClick={(e) => open(e.currentTarget.stop)}>
          <span /> <small />
        </button>
      ))}
      {talking && (
        <button className="speech" ref={speech} onClick={() => open(near)}>
          Hey {driver.name}! {near.line}
        </button>
      )}
    </div>
  )
}
