import { useEffect, useState } from "react"
import { REPO_COUNT, CONTRIBUTIONS, CONTRIBUTION_CALENDAR } from "../data/stats"

/**
 * Live contribution calendar for the last 365 days. The synced JSON already
 * renders a real grid on first paint; this refreshes it with today's activity.
 * Times out after 20s so a dead third party never holds a request open for the
 * life of the page — the synced numbers are already on screen. The budget is
 * generous on purpose: on a weak GPU the WebGL backdrop can block the main
 * thread for several seconds right after load, and a response that arrived
 * during that stall must still be processed rather than aborted.
 */
async function fetchGitHubContributions(username) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${username}?y=last`,
      { signal: controller.signal }
    )
    if (!res.ok) return null
    const data = await res.json()
    const total = data.total?.lastYear || null
    const days = Array.isArray(data.contributions) ? data.contributions : null
    return total || days ? { total, days } : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function useCodingStats() {
  const [stats, setStats] = useState({
    github: {
      contributions: CONTRIBUTIONS,
      calendar: CONTRIBUTION_CALENDAR,
      repos: REPO_COUNT,
    },
  })

  useEffect(() => {
    let cancelled = false
    fetchGitHubContributions("aayush2724").then((gh) => {
      if (cancelled || !gh) return
      setStats((prev) => ({
        ...prev,
        github: {
          ...prev.github,
          contributions: gh.total || prev.github.contributions,
          calendar: gh.days || prev.github.calendar,
        },
      }))
    })
    return () => {
      cancelled = true
    }
  }, [])

  return stats
}
