import { useRef, useState } from "react"
import { useInView } from "framer-motion"
import { ArrowRight, CarFront } from "lucide-react"
import Rise from "./Rise"
import Traffic from "./Traffic"
import { BLOG, SECTIONS } from "../data/places"
import { pictures, useLook } from "../lib/look"

const ABOUT = {
  projects: "What I have built, with the code and the case studies.",
  about: "Who I am and what I am looking for.",
  skills: "The tools I use and what I built with each.",
  approach: "Where I start when I build something.",
  stats: "LeetCode and GitHub, day by day.",
  journey: "From my first program in 2023 to now.",
  play: "2048 with my tech stack on the tiles.",
  now: "What I am working on at the moment.",
  life: "Guitar, music and what is playing.",
  achievements: "Hackathons and awards.",
  contact: "Email, links and my résumé.",
  blog: "Notes from building these projects.",
}
const PINS = [...SECTIONS.filter((s) => s.place), BLOG]
const href = (id) => (id === "blog" ? "/blog" : "#" + id)

/**
 * The contents of the page, as the city it is taken from: a pin for every
 * section, on a picture that keeps its shape so the pins stay on their places.
 * Upright screens read the list below the picture instead.
 */
export default function CityMap() {
  const [over, setOver] = useState(null)
  const shown = PINS.find((p) => p.id === over)
  const frame = useRef(null), seen = useInView(frame, { once: true, amount: 0.35 })
  const { time } = useLook(), at = pictures(time)
  return (
    <section id="hq" className="city-map" aria-labelledby="map-title">
      <div className="map-frame" ref={frame} data-seen={seen}>
        <div className="map-picture">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={at + "map-tall.webp"} />
            <img src={at + "map.webp"} alt="The 3D city from above the bay" loading="lazy" decoding="async" />
          </picture>
          <Traffic day={time === "day"} />
        </div>
        <ol className="map-picture map-pins">
          {PINS.map(({ id, label, place, color, pin, tall }, i) => (
            <li key={id} style={{ "--n": i, "--color": color, "--x": pin[0] + "%", "--y": pin[1] + "%", "--tall-x": tall[0] + "%", "--tall-y": tall[1] + "%" }}>
              <a className="place-tag" href={href(id)} onMouseEnter={() => setOver(id)} onFocus={() => setOver(id)}>
                <span className="dot" style={{ background: color }} />
                <span>
                  {label} <small>{place}</small>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <div className="map-copy">
        <Rise id="map-title" text="The city map" />
        <p>Every part of this page is a place in my 3D city. Pick one to read about it here, or go and drive there.</p>
        <a className="btn" href="/#world">
          <CarFront size={18} strokeWidth={1.75} /> Drive the 3D city
        </a>
      </div>
      {/* What the pin under the pointer opens. The same facts are in the list on phones. */}
      <div className="map-card" data-on={Boolean(shown)} aria-hidden="true">
        {shown && (
          <>
            <img key={shown.id} src={`${at}${shown.id}.webp`} alt="" />
            <p>
              <b>{shown.place}</b>
              {ABOUT[shown.id]}
            </p>
          </>
        )}
      </div>
      <ul className="map-list">
        {PINS.map(({ id, label, place, color }) => (
          <li key={id}>
            <a href={href(id)}>
              <span className="dot" style={{ background: color }} />
              <span>
                {label}
                <small>{ABOUT[id]}</small>
              </span>
              <small>{place}</small>
              <ArrowRight size={18} strokeWidth={1.75} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
