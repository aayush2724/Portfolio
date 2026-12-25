import {
  siReact, siTypescript, siJavascript, siNodedotjs, siPython, siCplusplus,
  siFastapi, siMongodb, siPostgresql, siRedis, siDocker, siGit,
  siTailwindcss, siThreedotjs, siFirebase, siVercel, siLangchain,
} from "simple-icons"

const TOOLS = [
  siPython, siFastapi, siLangchain, siPostgresql, siRedis, siDocker, siMongodb, siNodedotjs, siCplusplus,
  siReact, siTypescript, siJavascript, siThreedotjs, siTailwindcss, siFirebase, siVercel, siGit,
]

/** The logos of the everyday tools. Each one says its name under the pointer. */
export default function ToolRow() {
  return (
    <ul className="tool-row">
      {TOOLS.map(({ title, path }) => (
        <li key={title}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" role="img" aria-label={title}>
            <path d={path} />
          </svg>
          <span aria-hidden="true">{title}</span>
        </li>
      ))}
    </ul>
  )
}
