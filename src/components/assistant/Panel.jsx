import { useEffect, useRef, useState } from "react"
import { ArrowUp, RotateCcw, X } from "lucide-react"
import Message from "./Message"
import { useIstClock } from "../../context/useIstClock"

const STATUS = {
  live: { dot: "var(--ok)", text: "live · grounded in the repositories" },
  offline: { dot: "var(--muted)", text: "offline guide · scripted" },
  unknown: { dot: "var(--muted)", text: "connecting…" },
}

/**
 * The chat, on a phone that slides up from the corner. Non-modal (the page
 * stays usable), closes on Escape, and scrolls its own log: data-lenis-prevent
 * keeps the wheel on the log instead of the page behind it.
 */
export default function Panel({ open, onClose, messages, busy, waking, mode, greeting, suggestions, projectName, onClearProject, onSend, onClear }) {
  const [input, setInput] = useState("")
  const inputRef = useRef(null)
  const endRef = useRef(null)
  const time = useIstClock()

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100)
  }, [open])

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" })
  }, [messages, open, busy])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  // While the first probe runs (or the API wakes) questions wait; typing still works.
  const connecting = mode === "unknown" && !waking
  const submit = () => {
    const text = input.trim()
    if (!text || busy || connecting) return
    setInput("")
    onSend(text)
  }
  const status = waking ? { dot: "var(--ember)", text: "waking the assistant up (free hosting naps)…" } : STATUS[mode] || STATUS.unknown

  return (
    <div id="portfolio-assistant" role="dialog" aria-label="Portfolio assistant" className="phone">
      <div className="phone-screen">
        <div className="phone-status">
          <span aria-hidden="true">{time}</span>
          <span data-testid="assistant-status">
            <i className="dot" style={{ background: status.dot }} />
            {status.text}
          </span>
        </div>
        <div className="phone-top">
          <h2>Ask about my work</h2>
          <button
            type="button"
            className="btn icon"
            aria-label="Clear conversation"
            title="Clear conversation"
            onClick={() => {
              onClear()
              setInput("")
            }}
          >
            <RotateCcw size={18} strokeWidth={1.75} />
          </button>
          <button type="button" className="btn icon" aria-label="Hide the assistant panel" onClick={onClose}>
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        {projectName && (
          <div className="phone-topic" data-testid="project-context">
            <span>
              Talking about <b>{projectName}</b>
            </span>
            <button type="button" onClick={onClearProject} aria-label={`Stop focusing on ${projectName}`}>
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        )}

        <div role="log" aria-live="polite" data-lenis-prevent="" className="phone-log">
          {messages.length === 0 && <p className="bubble">{greeting}</p>}
          {messages.map((m) => (
            <Message key={m.id} message={m} />
          ))}
          <div ref={endRef} />
        </div>

        {messages.length === 0 && (
          <div className="phone-ideas">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => onSend(s)} disabled={connecting}>
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="phone-input">
          <input
            ref={inputRef}
            aria-label="Ask the portfolio assistant a question"
            autoComplete="off"
            maxLength={800}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder={projectName ? `Ask about ${projectName}` : "Ask about a project or a technology"}
            disabled={busy}
          />
          <button type="button" className="btn go icon" aria-label="Send message" onClick={submit} disabled={busy || connecting || !input.trim()}>
            <ArrowUp size={20} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  )
}
