/**
 * What each page says about itself. The app uses it for the tab title; the
 * build (scripts/build-pages.mjs) uses it to write one HTML file per page, so
 * search engines and link previews see that page rather than the home page.
 */
export const SITE_URL = "https://aayush-2724.vercel.app"

// Same words as index.html (pages.test.js checks).
export const HOME_META = {
  path: "/",
  title: "Aayush Kumar — Backend & AI Engineer & CS Student",
  description:
    "Explore Aayush Kumar’s 3D portfolio world: an interactive island filled with projects, writing, milestones and the work behind them.",
}

export const BLOG_META = {
  path: "/blog",
  title: "Blog — Aayush Kumar",
  description: "Engineering notes by Aayush Kumar on production recovery, application security, and work in progress.",
}

export const workMeta = (cs) => ({
  path: `/work/${cs.id}`,
  title: `${cs.name} — Aayush Kumar`,
  description: `${cs.name} — ${cs.tagline}. A project by Aayush Kumar.`,
})

export const postMeta = (post) => ({
  path: `/blog/${post.slug}`,
  title: `${post.title} — Aayush Kumar`,
  description: post.summary || `${post.title}, a short post by Aayush Kumar.`,
})
