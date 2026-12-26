import { useEffect, useRef, useState } from "react"
import { useLowPower, usePrefersReducedMotion } from "../context/motion"
import { pictures, useLook } from "../lib/look"

/**
 * The same picture, moving. Its video is fetched when the picture comes near and only runs while it is on screen.
 * It rests while the page scrolls: many machines decode it on the processor, and then the scrolling would stutter.
 */
function Film({ src, once }) {
  const video = useRef(null)
  const [near, setNear] = useState(false)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = video.current
    const approach = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "50% 0px" })
    // play() is refused while a phone saves its battery; the still picture then stays.
    let here = false, rest = 0
    const run = () => here && !el.ended && el.play().catch(() => {})
    const watch = new IntersectionObserver(([e]) => {
      here = e.isIntersecting
      if (here) {
        run()
        window.addEventListener("scroll", onScroll, { passive: true })
      } else {
        window.removeEventListener("scroll", onScroll)
        clearTimeout(rest)
        rest = 0
        el.pause()
      }
    })
    const onScroll = () => {
      if (!here) return
      if (!rest) el.pause()
      clearTimeout(rest)
      rest = setTimeout(() => { rest = 0; run() }, 140)
    }
    if (!near) approach.observe(el)
    else watch.observe(el)
    return () => {
      approach.disconnect()
      watch.disconnect()
      clearTimeout(rest)
      window.removeEventListener("scroll", onScroll)
    }
  }, [near])
  // AV1 first: smaller, and decoded in software everywhere. Older iPhones take the other file, which only the upright film has.
  return (
    <video key={near} ref={video} muted loop={!once} playsInline preload="auto" tabIndex={-1} data-on={on} onPlaying={() => setOn(true)}>
      {near && <source src={src + ".webm"} type={'video/webm; codecs="av01.0.08M.10"'} />}
      {near && src.endsWith("-tall") && <source src={src + ".mp4"} type="video/mp4" />}
    </video>
  )
}

/**
 * A picture of a place in the 3D city, behind whatever stands in front of it. Upright screens get their own crop.
 * `film` says there is a moving version: "wide" for large screens only, "both" for phones too. With `once` it ends on the picture.
 */
export default function Shot({ name, large = false, eager = false, film = "", once = false, className = "", onLoad, children }) {
  const { time, weather, motion } = useLook()
  const still = usePrefersReducedMotion(), light = useLowPower()
  const at = pictures(time)
  const upright = typeof window !== "undefined" && window.matchMedia("(max-aspect-ratio: 1/1)").matches
  const moving = film && time === "night" && !navigator.connection?.saveData && (!upright || film === "both") && (!light || motion === "full")
  return (
    <div className={`shot ${className}`} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={`${at}${name}-tall.webp`} />
        {large && <source media="(min-width: 2000px)" srcSet={`${at}${name}-2560.webp`} />}
        <img src={`${at}${name}.webp`} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onLoad={onLoad} />
      </picture>
      {moving && <Film key={upright} once={once} src={`/city/film/${name}${upright ? "-tall" : ""}`} />}
      {children}
      {weather !== "clear" && !still && (
        <>
          <i className="fall" />
          {!light && <i className="fall near" />}
        </>
      )}
    </div>
  )
}
