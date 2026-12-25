import { useState } from "react"

let first = 0 // when my name first came on screen

/** For `--ago`: an entrance that has already been seen on the other side stays finished, one still running goes on. */
export function useAgo() {
  const [ago] = useState(() => (first ||= performance.now()) - performance.now())
  return ago + "ms"
}

/** Letters that rise one after the other (`.rise` in island.css). `from` is the number of the first. */
export const letters = (word, from = 0) =>
  [...word].map((letter, i) => (
    <i key={i} style={{ "--n": from + i }}>
      {letter}
    </i>
  ))

export function Name() {
  return (
    <h1 className="name" aria-label="Aayush Kumar">
      <span aria-hidden="true">{letters("Aayush")}</span> <span aria-hidden="true">{letters("Kumar", 4)}</span>
    </h1>
  )
}

/** The first thing on screen, while the city loads and after. Its buttons are the children. */
export default function Title({ children, problem }) {
  return (
    <section className="splash" style={{ "--ago": useAgo() }}>
      <Name />
      <h2>Backend & AI Engineer</h2>
      {problem ? <p role="alert">{problem}</p> : <p>My portfolio is a city you can drive through. Prefer to read? The text version has all of it.</p>}
      <div className="actions">{children}</div>
    </section>
  )
}
