/**
 * Vite plugin: after the build, write one HTML file per case study and blog
 * post (dist/work/<id>.html, dist/blog/<slug>.html, dist/blog.html) and list
 * them in the sitemap. Each is index.html with that page's own title,
 * description, address, share image and no-script text; the same app starts
 * on it. Unknown addresses have no file, so the host still serves 404.html.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { buildPosts } from "../src/data/content.js"
import { BLOG_SCENARIOS } from "../src/data/blogScenarios.js"
import { caseStudies } from "../src/data/caseStudies.js"
import { BLOG_META, SITE_URL, postMeta, workMeta } from "../src/data/pages.js"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const POSTS_DIR = resolve(ROOT, "src/content/posts")

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** A post's markdown as plain headings and paragraphs, for readers without JavaScript. */
export function plainHtml(markdown) {
  return markdown
    .split(/\n{2,}/)
    .map((block) => {
      const heading = /^#{1,6}\s+(.*)$/.exec(block)
      const text = esc((heading ? heading[1] : block).replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|`/g, ""))
      return heading ? `<h2>${text}</h2>` : `<p>${text}</p>`
    })
    .join("\n")
}

/** Link previews need a JPG: covers under /blog have a -share.jpg copy; an SVG cover keeps the site's image. */
const shareImage = (cover) => {
  const image = cover?.startsWith("/blog/") ? cover.replace(/\.webp$/, "-share.jpg") : cover
  return image?.endsWith(".jpg") ? image : null
}

export function sitePages() {
  const posts = buildPosts(
    Object.fromEntries(
      readdirSync(POSTS_DIR)
        .filter((f) => f.endsWith(".md"))
        .map((f) => [f, readFileSync(resolve(POSTS_DIR, f), "utf8")]),
    ),
  )
  return [
    ...caseStudies.map((cs) => ({
      ...workMeta(cs),
      heading: cs.name,
      image: shareImage(cs.cover),
      body: `<p>${esc(cs.approach?.description || cs.tagline)}</p>`,
    })),
    {
      ...BLOG_META,
      heading: "Blog",
      body: `<ul>${posts.map((p) => `<li><a href="/blog/${p.slug}">${esc(p.title)}</a></li>`).join("")}</ul>`,
    },
    ...posts.map((p) => ({
      ...postMeta(p),
      heading: p.title,
      date: p.date,
      image: shareImage(BLOG_SCENARIOS[p.slug] && `/blog/${BLOG_SCENARIOS[p.slug].cover}.webp`),
      body: plainHtml(p.body),
    })),
  ]
}

/** Replace exactly one match, or fail the build: a silent miss would ship the home page's words. */
function swap(html, pattern, value) {
  if (html.match(new RegExp(pattern, "g"))?.length !== 1) throw new Error(`build-pages: expected one match for ${pattern}`)
  return html.replace(pattern, () => value)
}

export function pageHtml(template, page) {
  const title = esc(page.title)
  const description = esc(page.description)
  const url = SITE_URL + page.path
  const meta = (html, attr, name, value) =>
    swap(html, new RegExp(`<meta ${attr}="${name}" content="[^"]*" />`), `<meta ${attr}="${name}" content="${value}" />`)

  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${title}</title>`)
  html = swap(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
  html = swap(html, /<link rel="preload" href="\/lilita\.woff2"[^>]*>/, "") // the city's title font
  html = swap(
    html,
    /<noscript>\s*<main[\s\S]*?<\/noscript>/, // a comment above also says <noscript>
    `<noscript><main class="mx-auto max-w-2xl space-y-4 bg-bg px-6 py-16 font-body text-fg"><h1>${esc(page.heading)}</h1>\n<p>${description}</p>\n${page.body}\n<p><a href="/">Aayush Kumar’s portfolio</a></p></main></noscript>`,
  )
  html = meta(html, "name", "description", description)
  html = meta(html, "property", "og:type", page.date ? "article" : "website")
  html = meta(html, "property", "og:url", url)
  for (const [attr, prefix] of [["property", "og"], ["name", "twitter"]]) {
    html = meta(html, attr, `${prefix}:title`, title)
    html = meta(html, attr, `${prefix}:description`, description)
    if (!page.image) continue
    html = meta(html, attr, `${prefix}:image`, SITE_URL + page.image)
    html = meta(html, attr, `${prefix}:image:alt`, `Cover image for ${esc(page.heading)}`)
  }
  // The stated size is the site image's; crawlers measure the others themselves.
  if (page.image) html = html.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, "")
  return html
}

export default function buildPages() {
  let outDir
  return {
    name: "build-pages",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (!existsSync(resolve(outDir, "index.html"))) return // the build itself failed
      const template = readFileSync(resolve(outDir, "index.html"), "utf8")
      const pages = sitePages()
      for (const page of pages) {
        const file = resolve(outDir, `.${page.path}.html`)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, pageHtml(template, page))
      }
      const sitemap = resolve(outDir, "sitemap.xml")
      const urls = pages.map((p) => `  <url>\n    <loc>${SITE_URL}${p.path}</loc>${p.date ? `\n    <lastmod>${p.date}</lastmod>` : ""}\n  </url>\n`)
      writeFileSync(sitemap, swap(readFileSync(sitemap, "utf8"), /<\/urlset>/, `${urls.join("")}</urlset>`))
    },
  }
}
