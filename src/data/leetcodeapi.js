import staticData from "./portfolioData.json";

// ── Helpers ────────────────────────────────────────────────────────────────────

function parseStaticGitHub() {
  if (!staticData?.github) return [];
  return staticData.github.map((r) => ({
    name: r.name,
    description: r.description || "No description",
    url: r.url,
    stars: r.stars,
    forks: r.forks || 0,
    language: r.language,
    topics: r.topics || [],
    updatedAt: new Date(r.updatedAt).toLocaleDateString(),
  }));
}

export const fetchGitHubProjects = async () => parseStaticGitHub()

export const fetchGitHubContributions = async () => staticData.githubStats?.contributions || 0

/** Returns the ISO timestamp when data was last synced by CI */
export const getLastSyncTime = () => staticData?.lastUpdated || null;
