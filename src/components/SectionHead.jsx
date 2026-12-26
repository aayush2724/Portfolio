import Shot from "./Shot"
import { PLACES } from "../data/places"

/** The name tag of a section's place, which is also the way into the 3D city there. */
export function PlaceTag({ id }) {
  const { place, color } = PLACES[id]
  return (
    <a className="place-tag" href={`/#world/${id}`}>
      <span className="dot" style={{ background: color }} />
      {place} <small>See it in 3D</small>
    </a>
  )
}

/** How a section opens: the picture of its place, the place's name tag and the title. The section itself is a `.scene`. A page of its own passes `as="h1"`. */
export default function SectionHead({ id, title, aside, as: Title = "h2" }) {
  return (
    <>
      <Shot name={id} film="wide" eager={Title === "h1"} />
      <header className="head column">
        <PlaceTag id={id} />
        <Title className="section-title">
          {title}
        </Title>
        {aside && <p className="head-aside">{aside}</p>}
      </header>
    </>
  )
}
