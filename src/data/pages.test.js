import { existsSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { pageHtml, plainHtml, sitePages } from "../../scripts/build-pages.mjs"
import { caseStudies } from "./caseStudies"
import { HOME_META, SITE_URL } from "./pages"
import { POSTS } from "./posts"

const index = readFileSync("index.html", "utf8")

it("home page words match index.html", () => {
  expect(index).toMatch(/<div id="root">\s*<main[\s\S]*href="\/#hero"/)
  expect(index).toContain("Loading portfolio")
  expect(index).toContain(`<title>${HOME_META.title}</title>`)
  expect(index).toContain(`<meta name="description" content="${HOME_META.description}" />`)
  expect(index).toContain(`<link rel="canonical" href="${SITE_URL}${HOME_META.path}" />`)
})

it("builds one page for every case study and post, each describing itself", () => {
  const pages = sitePages()
  expect(pages.map((p) => p.path).sort()).toEqual(
    [...caseStudies.map((c) => `/work/${c.id}`), "/blog", ...POSTS.map((p) => `/blog/${p.slug}`)].sort(),
  )
  for (const page of pages) {
    const html = pageHtml(index, page)
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${page.path}" />`)
    expect(html).toContain(`<meta property="og:url" content="${SITE_URL}${page.path}" />`)
    expect(html).not.toContain(HOME_META.description)
    // The app still has to start on it.
    expect(html).toMatch(/<div id="root">\s*<main/)
    expect(html).not.toContain("I build APIs and AI tools")
    expect(html).toContain('<script type="module" src="/src/main.jsx">')
    expect(html).toContain('<link rel="stylesheet"')
    if (page.image) expect(existsSync(`public${page.image}`), page.image).toBe(true)
  }
})

it("escapes page text", () => {
  expect(plainHtml('## A <b> & "c"\n\nsee [this](https://x.test) `<script>`')).toBe(
    "<h2>A &lt;b&gt; &amp; &quot;c&quot;</h2>\n<p>see this &lt;script&gt;</p>",
  )
})
