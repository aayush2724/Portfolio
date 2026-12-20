import { useEffect, useState } from "react"
import { badges, wallet } from "../three/drive"

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Keep session state if storage is unavailable. */ }
}
export default function WorldSocial({ panel, name, xp, found, active }) {
  const [coffees, setCoffees] = useState(() => {
    const value = read("island-coffees", 0)
    return Number.isSafeInteger(value) && value >= 0 ? value : 0
  })
  const [suggestion, setSuggestion] = useState("")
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
  const coins = wallet(found, coffees)
  if (panel === "Coffee shop") return <>
    <p>Welcome to Pixel Café. Earn 1 coin per 10 XP, including collected stars. Your XP and achievements stay yours when you spend.</p>
    <strong aria-live="polite">{coins} coins · {coffees} coffees enjoyed</strong>
    <button disabled={coins < 5} onClick={() => setCoffees((count) => {
      if (wallet(found, count) < 5) return count
      save("island-coffees", count + 1)
      return count + 1
    })}>☕ Buy a virtual coffee · 5 coins</button>
    {coffees > 0 && <p role="status">Your coffee is ready. Take a seat and enjoy the sea breeze!</p>}
    <label htmlFor="cafe-suggestion">What could I improve about my work or portfolio?</label>
    <textarea id="cafe-suggestion" maxLength={1500} rows={5} value={suggestion} onChange={(event) => setSuggestion(event.target.value)} />
    <button disabled={!suggestion.trim()} onClick={() => {
      window.location.href = "mailto:aayush2615@gmail.com?subject=" + encodeURIComponent("Pixel Café suggestion") + "&body=" + encodeURIComponent(`From ${name}\n\n${suggestion.trim()}`)
    }}>Prepare suggestion email ↗</button>
    <small>Opens your email app; send the email there to deliver your suggestion.</small>
  </>
  if (panel === "Achievements") return <div className="world-badges">{badges(found).map((badge) => <section key={badge.name}><h3>{badge.earned ? "🏆" : "🔒"} {badge.name}</h3><p>{badge.detail} · {badge.earned ? "Unlocked!" : "In progress"}</p></section>)}</div>
  if (panel === "Leaderboard") return <><p>Top performers on this browser · ranked by lifetime XP. Choose a different player name in the garage to play another profile. World exploration progress is shared on this device.</p><ol>{leaders.map((row) => <li key={row.name}><strong>{row.name}</strong> · {row.xp} XP</li>)}</ol><small>Scores are saved on this device, not shared across visitors.</small></>
  return null
}
