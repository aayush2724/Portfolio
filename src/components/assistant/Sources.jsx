import { safeHref } from "../../lib/safeUrl"

const KIND_LABEL = { readme: "README", project: "project", portfolio_copy: "portfolio", portfolio: "portfolio", knowledge: "record", skill: "evidence" }

/** The evidence an answer rests on: README sections at a commit, project records, portfolio copy. */
export default function Sources({ items }) {
  if (!items?.length) return null
  return (
    <div className="sources">
      <h3>Sources</h3>
      <ol>
        {items.map((s) => {
          const href = safeHref(s.url)
          const label = s.title || s.url
          return (
            <li key={s.id || s.url}>
              <b>{s.id}</b>
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              ) : (
                <span>{label}</span>
              )}
              {s.kind && <small>{KIND_LABEL[s.kind] || s.kind}</small>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
