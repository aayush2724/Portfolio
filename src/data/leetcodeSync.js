/** Pure helpers for archived LeetCode snapshots. */
const DAY_MS = 86_400_000
const isoOf = (date) => date.toISOString().slice(0, 10)

/** Longest run of consecutive active dates in a { date: count } map. */
export function longestStreak(days) {
  const dates = Object.keys(days).filter((d) => days[d]).sort()
  let best = 0
  let run = 0
  let prev = null
  for (const d of dates) {
    const t = Date.parse(`${d}T00:00:00Z`)
    run = prev !== null && t - prev === DAY_MS ? run + 1 : 1
    best = Math.max(best, run)
    prev = t
  }
  return best
}

/**
 * Combine accounts into the shape portfolioData.json carries under `leetcode`.
 * The calendar spans the last 365 days ending `today`, in the compact
 * { from, to, days } shape the heatmap reads (src/data/contributions.js).
 */
export function mergeLeetCodeAccounts(accounts, today = new Date()) {
  const to = isoOf(today)
  const from = isoOf(new Date(Date.parse(`${to}T00:00:00Z`) - 364 * DAY_MS))

  const days = {}
  const stats = { totalSolved: 0, easy: 0, medium: 0, hard: 0, totalSubmissions: 0 }
  for (const a of accounts) {
    stats.totalSolved += a.solved
    stats.easy += a.easy
    stats.medium += a.medium
    stats.hard += a.hard
    stats.totalSubmissions += a.submissions
    for (const [date, count] of Object.entries(a.days)) {
      if (date >= from && date <= to) days[date] = (days[date] || 0) + count
    }
  }

  return {
    stats,
    streak: longestStreak(days),
    totalActiveDays: Object.keys(days).length,
    calendar: { from, to, days },
  }
}

/** Usernames from the comma-separated LEETCODE_USERNAMES value. */
export const parseUsernames = (value) =>
  (value || "").split(",").map((s) => s.trim()).filter(Boolean)
