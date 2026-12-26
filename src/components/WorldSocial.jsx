import { useEffect, useState } from "react"
import { Lock, Trophy } from "lucide-react"
import { badges, wallet } from "../three/drive"
import { COURSES, lapTime } from "../world/play/race"
import { API_URL } from "../lib/assistantClient"

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep session state if storage is unavailable. */ }
}
export default function WorldSocial({ panel, name, xp, found, active, records = {} }) {
  const [coffees, setCoffees] = useState(() => {
    const value = read("island-coffees", 0)
    return Number.isSafeInteger(value) && value >= 0 ? value : 0
  })
  const [suggestion, setSuggestion] = useState("")
  const [senderName, setSenderName] = useState(name)
  const [senderEmail, setSenderEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [sendStatus, setSendStatus] = useState("")
  const [leaders, setLeaders] = useState(() => {
    const rows = read("island-leaders", [])
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.name === "string" && Number.isFinite(r.xp) && r.xp >= 0).slice(0, 10) : []
  })
  // shortcut: rankings stay on this device; use a server for shared visitor scores.
  useEffect(() => {
    if (!active || xp === 0) return
    setLeaders((rows) => {
      const next = [...rows.filter((r) => r.name !== name), { name, xp: Math.max(xp, rows.find((r) => r.name === name)?.xp || 0) }].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name)).slice(0, 10)
      save("island-leaders", next)
      return next
    })
  }, [name, xp, active])
  const coins = wallet(found, coffees), courses = Object.entries(COURSES), won = courses.filter(([id]) => records.races?.[id]?.place === 1).length
  if (panel === "Coffee shop") return <>
    <p>Welcome to Pixel Café. Earn 1 coin per 10 XP, including collected stars. Your XP and achievements stay yours when you spend.</p>
    <strong aria-live="polite">{coins} coins · {coffees} {coffees === 1 ? "coffee" : "coffees"} enjoyed</strong>
    <button disabled={coins < 5} onClick={() => setCoffees((count) => {
      if (wallet(found, count) < 5) return count
      save("island-coffees", count + 1)
      return count + 1
    })}>Buy a virtual coffee · 5 coins</button>
    {coffees > 0 && <p role="status">Your coffee is ready. Take a seat and enjoy the sea breeze.</p>}
    <form className="cafe-message" onInput={() => setSendStatus("")} onSubmit={async (event) => {
      event.preventDefault()
      if (sending) return
      setSending(true)
      setSendStatus("")
      try {
        const response = await fetch(`${API_URL}/api/v1/contact`, {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: senderName, email: senderEmail, message: suggestion }),
        })
        if (response.status !== 204) {
          setSendStatus(response.status === 429 ? "Too many messages. Please try again later." :
            "Couldn’t send right now. Try again later or email aayush2615@gmail.com.")
          return
        }
        setSuggestion("")
        setSendStatus("Message sent. Thanks for taking the time to write.")
      } catch {
        setSendStatus("Couldn’t confirm delivery. Check your connection and try again.")
      } finally {
        setSending(false)
      }
    }}>
      <label htmlFor="cafe-name">Your name</label>
      <input id="cafe-name" autoComplete="name" readOnly={sending} required maxLength={80} value={senderName} onChange={(event) => setSenderName(event.target.value)} />
      <label htmlFor="cafe-email">Your email</label>
      <input id="cafe-email" autoComplete="email" readOnly={sending} type="email" required maxLength={254} value={senderEmail} onChange={(event) => setSenderEmail(event.target.value)} />
      <label htmlFor="cafe-suggestion">What could I improve about my work or portfolio?</label>
      <textarea id="cafe-suggestion" readOnly={sending} required maxLength={1500} rows={5} value={suggestion} onChange={(event) => setSuggestion(event.target.value)} />
      <button type="submit" disabled={sending || !senderName.trim() || !suggestion.trim()}>{sending ? "Sending…" : "Send message"}</button>
      <small role="status">{sendStatus || "I’ll use your email to reply."}</small>
    </form>
  </>
  if (panel === "Achievements") return <div className="world-badges">
    {badges(found).map((badge) => <section key={badge.name}><h3>{badge.earned ? <Trophy size={18} /> : <Lock size={18} />} {badge.name}</h3><p>{badge.detail} · {badge.earned ? "Unlocked" : "In progress"}</p></section>)}
    <section><h3>{won === courses.length ? <Trophy size={18} /> : <Lock size={18} />} Street racer</h3><p>Win every race · {won}/{courses.length} won</p></section>
    {records.drift > 0 && <section><h3>Best drift</h3><p>{records.drift.toLocaleString("en-US")} points</p></section>}
    {courses.filter(([id]) => records.races?.[id]).map(([id, { name }]) => <section key={id}><h3>{name}</h3><p>Best time {lapTime(records.races[id].time)}</p></section>)}
  </div>
  if (panel === "Leaderboard") return <><p>Top performers on this browser · ranked by lifetime XP. Choose a different player name in the garage to play another profile. World exploration progress is shared on this device.</p><ol>{leaders.map((row) => <li key={row.name}><strong>{row.name}</strong> · {row.xp} XP</li>)}</ol><small>Scores are saved on this device, not shared across visitors.</small></>
  return null
}
