import { renderMarkdown } from "../GithubReadme"
import Sources from "./Sources"

function Typing() {
  return (
    <span className="typing" aria-label="Thinking">
      <i />
      <i />
      <i />
    </span>
  )
}

/**
 * One chat bubble. Assistant text is Markdown rendered through the site's
 * safe renderer with images off and links limited to the hosts the evidence
 * came from, so nothing an answer contains can load a tracker or point away
 * from the repositories.
 */
export default function Message({ message }) {
  const isUser = message.role === "user"
  const streaming = message.status === "streaming"
  const linkHosts = message.offline ? null : message.meta?.link_hosts || ["github.com", typeof window !== "undefined" ? window.location.hostname : "localhost"]
  const body =
    isUser ? (
      <div className="whitespace-pre-wrap">{message.text}</div>
    ) : message.text ? (
      <div className="assistant-md">
        {renderMarkdown(message.text, { base: typeof window !== "undefined" ? window.location.origin : "https://aayush-2724.vercel.app/", images: false, linkHosts, headingShift: 2 })}
        {streaming && <span className="typing-caret" />}
      </div>
    ) : (
      <Typing />
    )

  return (
    <div className="bubble" data-role={message.role} data-status={message.status}>
      {body}
      {!isUser && message.status !== "streaming" && <Sources items={message.sources} />}
      {!isUser && message.offline && message.status === "done" && <small className="muted">scripted guide · offline</small>}
    </div>
  )
}
