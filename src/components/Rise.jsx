import { Fragment, useRef } from "react"
import { useInView } from "framer-motion"
import { letters } from "./Title"

/** The letters of a title, ready to rise once something around them has `data-seen`. Words stay whole, so it still wraps. */
export function risen(text) {
  let n = 0
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span aria-hidden="true">{letters(word, (n += word.length) - word.length)}</span>
    </Fragment>
  ))
}

/** A title that comes up letter by letter when it is first on screen. */
export default function Rise({ as: Tag = "h2", text, className = "", ...rest }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <Tag ref={ref} className={"rise " + className} data-seen={seen} aria-label={text} {...rest}>
      {risen(text)}
    </Tag>
  )
}
