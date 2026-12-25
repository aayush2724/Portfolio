import { useEffect, useRef } from "react"
import { useLowPower } from "../context/motion"
import { VIEW } from "../data/places"

const W = 1280, H = 720
const CARS = 130
const SPEED = 15 // metres a second
const HALF = 2.4 // from the middle of the street to the middle of a lane
const PAINTS = ["#f1eee6", "#f1eee6", "#1d2026", "#8d939b", "#a3261a", "#2b4a78"]

const onto = (x, z) => {
  const [a, b, c, d, e, f, g, h, i] = VIEW, s = g * x + h * z + i
  return [((a * x + b * z + c) / s) * W, ((d * x + e * z + f) / s) * H, 1 / s]
}

/** Cars on the streets of the aerial picture: by night white lamps towards us and red ones away, by day their paint. `city/map-roads` knows which bit of street a house hides. */
export default function Traffic({ day }) {
  const canvas = useRef(null)
  const light = useLowPower()
  useEffect(() => {
    if (light) return undefined
    const el = canvas.current, ctx = el.getContext("2d"), roads = new Image()
    roads.src = "/city/map-roads.webp"
    // Nine avenues and nine streets, 120 and 90 metres apart, with one lane each way.
    const cars = Array.from({ length: CARS }, () => {
      const across = Math.random() < 0.5, way = Math.random() < 0.5 ? 1 : -1, line = Math.floor(Math.random() * 9)
      return { across, way, line: across ? line * 90 - 540 + HALF * way : line * 120 - 480 - HALF * way, from: across ? -480 : -540, long: across ? 960 : 720, at: Math.random(), paint: PAINTS[Math.floor(Math.random() * PAINTS.length)], speed: SPEED * (0.7 + Math.random() * 0.6) }
    })
    let raf = 0, last = 0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 30 || !roads.naturalWidth) return // 30 pictures a second are plenty for dots
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      ctx.globalCompositeOperation = "source-over"
      ctx.clearRect(0, 0, W, H)
      if (!day) ctx.globalCompositeOperation = "lighter"
      for (const car of cars) {
        car.at = (car.at + (dt * car.speed) / car.long) % 1
        const along = car.from + (car.way > 0 ? car.at : 1 - car.at) * car.long, near = car.across ? car.way < 0 : car.way > 0
        const [x, y, size] = onto(car.across ? along : car.line, car.across ? car.line : along), r = Math.max(0.9, size * 1.15)
        ctx.fillStyle = day ? car.paint : near ? "rgb(255 238 205 / 0.95)" : "rgb(255 58 34 / 0.95)"
        ctx.fillRect(x - r, y - r / 2, r * 2, r)
        if (day) continue
        ctx.fillStyle = near ? "rgb(255 214 150 / 0.2)" : "rgb(255 40 20 / 0.2)"
        ctx.beginPath()
        ctx.arc(x, y, r * 3.2, 0, 7)
        ctx.fill()
      }
      ctx.globalCompositeOperation = "destination-in"
      ctx.drawImage(roads, 0, 0, W, H)
    }
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(frame)
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [light, day])
  return light ? null : <canvas ref={canvas} className="traffic" width={W} height={H} aria-hidden="true" />
}
