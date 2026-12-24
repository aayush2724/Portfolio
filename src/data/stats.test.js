import { expect, it } from "vitest"
import portfolioData from "./portfolioData.json"
import { REPO_COUNT, RECENT_REPOS } from "./stats"

it("counts repos from the synced total, not from the capped display list", () => {
  expect(portfolioData.githubStats.publicRepos).toBe(REPO_COUNT)
  expect(REPO_COUNT).toBeGreaterThanOrEqual(RECENT_REPOS.length)
})
