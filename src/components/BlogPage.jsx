import { useEffect, useRef, useState } from "react"
import { readmeHeadings, renderMarkdown } from "./GithubReadme"
import { MD_CTX, RouteLink } from "./NowSection"
import { BLOG_REVIEW, POSTS, getPost } from "../data/posts"
import { formatDate } from "../data/content"
import SoundToggle from "./SoundToggle"
import BlogTimeline from "./BlogTimeline"
import BlogScenario from "./BlogScenario"
import BlogReadingGuide from "./BlogReadingGuide"
import { BLOG_SCENARIOS } from "../data/blogScenarios"
import "./blog-timeline.css"
import "./blog-article.css"

const HOME_TITLE = "Aayush Kumar — Full-Stack Developer & CS Student"

function BlogBar({ children, onBack, actions }) {
  return (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-3 font-mono text-xs uppercase tracking-widest">
      {children}
      <span className="flex items-center gap-4">
        <SoundToggle className="md:hidden" />
        {actions}
        <button onClick={onBack} className="transition-colors hover:text-[var(--accent)]" style={{ color: "var(--muted)" }}>
          ← back to portfolio
        </button>
      </span>
    </div>
  )
}

/**
 * The blog, served at #/blog (index) and #/blog/:slug (post). Hash routes
 * share one document, so the title and description are swapped per page
 * and restored on the way out, the same as the case-study pages.
 */
export default function BlogPage({ slug, onBack, actions }) {
  const post = slug ? getPost(slug) : null
  const articleRef = useRef(null)

  useEffect(() => {
    const desc = document.querySelector('meta[name="description"]')
    const originalDesc = desc?.getAttribute("content")
    if (post) {
      document.title = `${post.title} — Aayush Kumar`
      desc?.setAttribute("content", post.summary || `${post.title}, a short post by Aayush Kumar.`)
    } else if (slug) {
      document.title = "Post not found — Aayush Kumar"
    } else {
      document.title = "Blog — Aayush Kumar"
      desc?.setAttribute("content", "Engineering notes by Aayush Kumar on production recovery, application security, and work in progress.")
    }
    return () => {
      document.title = HOME_TITLE
      if (desc && originalDesc != null) desc.setAttribute("content", originalDesc)
    }
  }, [post, slug])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [slug])


  if (slug && !post) {
    return (
      <main id="main" tabIndex={-1} className="blog-page relative z-10 mx-auto min-h-screen max-w-3xl px-6 pb-24 pt-28 outline-none">
        <BlogBar onBack={onBack} actions={actions}>
          <RouteLink to="#/blog" className="transition-colors hover:text-[var(--accent)]">
            <span style={{ color: "var(--muted)" }}>← all posts</span>
          </RouteLink>
        </BlogBar>
        <p className="font-mono text-sm" style={{ color: "var(--muted)" }}>
          $ cat blog/{slug}.md
          <br />
          cat: no such post
        </p>
        <h1 className="mt-4 font-display text-4xl uppercase leading-tight md:text-6xl">Post not found</h1>
        <PostList />
      </main>
    )
  }

  if (!post) {
    return (
      <main id="main" tabIndex={-1} className="blog-page relative z-10 mx-auto min-h-screen max-w-3xl px-6 pb-24 pt-28 outline-none">
        <BlogBar onBack={onBack} actions={actions}>
          <span className="normal-case tracking-[0.08em]" style={{ color: "var(--muted)" }}>
            ~/blog · {POSTS.length} {POSTS.length === 1 ? "post" : "posts"}{BLOG_REVIEW ? " · local review" : ""}
          </span>
        </BlogBar>
        <h1 className="font-display text-5xl uppercase leading-none md:text-7xl">Blog</h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed" style={{ color: "var(--muted)" }}>
          Engineering notes on production systems, application security, and what I’m building.
        </p>
        <BlogIndex />
      </main>
    )
  }

  const scenario = BLOG_SCENARIOS[post.slug]

  return (
    <main id="main" tabIndex={-1} className="blog-page relative z-10 mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-28 outline-none sm:px-8">
      <BlogBar onBack={onBack} actions={actions}>
        <RouteLink to="#/blog" className="transition-colors hover:text-[var(--accent)]">
          <span style={{ color: "var(--muted)" }}>← all posts</span>
        </RouteLink>
      </BlogBar>
      <article className="blog-article" ref={articleRef}>
        <BlogReadingGuide key={post.slug} articleRef={articleRef} />
        <header className="blog-article-header">
          <p className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min read{post.draft ? " · Draft" : ""}
          </p>
          <h1 className="mt-3 font-display text-4xl uppercase leading-tight md:text-6xl">{post.title}</h1>
          {post.summary && (
            <p className="mt-4 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--muted)" }}>
              {post.summary}
            </p>
          )}
          {post.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
              {post.tags.map((t) => (
                <li key={t} className="rounded-full border border-[var(--line)] px-3 py-1 font-mono text-xs" style={{ color: "var(--muted)" }}>
                  {t}
                </li>
              ))}
            </ul>
          )}
        </header>
        {scenario && (
          <>
            <picture className="blog-cover">
              <source media="(max-width: 600px)" srcSet={`/blog/${scenario.cover}-small.webp`} />
              <img src={`/blog/${scenario.cover}.webp`} alt={scenario.alt} width="1440" height="810" />
            </picture>
            <BlogScenario key={post.slug} scenario={scenario} />
          </>
        )}
        <div className="blog-article-text">
          <ArticleContents key={post.slug} body={post.body} />
          <div className="blog-body mt-10 border-t border-[var(--line)] pt-8">
            {renderMarkdown(post.body, { ...MD_CTX, anchors: true })}
          </div>
        </div>
      </article>
      {post.series ? (
        <SeriesNavigation post={post} />
      ) : (
        <PostList heading="More posts" posts={POSTS.filter((p) => p.slug !== post.slug).slice(0, 3)} />
      )}
    </main>
  )
}

const SERIES = [...new Set(POSTS.map((post) => post.series).filter(Boolean))]
const TRANSLOG = POSTS.filter((post) => post.series === "Translog" && post.milestone).reverse()

function BlogIndex() {
  const [series, setSeries] = useState("")
  const posts = series ? POSTS.filter((post) => post.series === series) : POSTS

  return (
    <>
      {SERIES.length > 0 && (
        <div role="group" aria-label="Filter posts by series" className="mt-10 flex flex-wrap gap-2">
          {["", ...SERIES].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={series === name}
              onClick={() => setSeries(name)}
              className="blog-filter"
            >
              {name || "All posts"}
            </button>
          ))}
        </div>
      )}
      {TRANSLOG.length > 0 && (!series || series === "Translog") && <BlogTimeline posts={TRANSLOG} />}
      <p role="status" className="sr-only">{posts.length} posts</p>
      <PostList posts={posts} />
    </>
  )
}

function ArticleContents({ body }) {
  const headings = readmeHeadings(body)
  if (headings.length < 3) return null

  function jump(slug) {
    const heading = document.getElementById(`readme-${slug}`)
    if (!heading) return
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: "start" })
  }

  return (
    <details className="mt-7 rounded-2xl border border-[var(--line)] bg-[var(--journal-paper)] p-4">
      <summary className="blog-section-link cursor-pointer rounded font-display text-base text-[var(--fg)]">
        In this article
      </summary>
      <ul className="mt-3 grid gap-1 sm:grid-cols-2">
        {headings.map(({ slug, text }) => (
          <li key={slug}>
            <button
              type="button"
              onClick={() => jump(slug)}
              className="blog-section-link min-h-11 rounded px-2 text-left text-sm text-[var(--muted)] hover:text-[var(--accent)]"
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

function SeriesNavigation({ post }) {
  const series = POSTS.filter((item) => item.series === post.series).reverse()
  const index = series.findIndex((item) => item.slug === post.slug)
  const links = [
    { label: "Previous entry", item: series[index - 1] },
    { label: "Next entry", item: series[index + 1] },
  ].filter(({ item }) => item)
  if (!links.length) return null

  return (
    <nav aria-label={`${post.series} posts`} className="mt-14 border-t border-[var(--line)] pt-6">
      <h2 className="font-display text-xl text-[var(--fg)]">{post.series}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {links.map(({ label, item }) => (
          <li key={item.slug}>
            <RouteLink
              to={`#/blog/${item.slug}`}
              className="block h-full rounded-2xl border border-[var(--line)] p-4 hover:border-[var(--accent)]"
            >
              <span className="block text-xs text-[var(--accent)]">{label}</span>
              <span className="mt-2 block text-sm text-[var(--fg)]">{item.title}</span>
            </RouteLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function PostList({ heading, posts = POSTS }) {
  if (!posts.length) return null
  return (
    <section className={heading ? "mt-14" : "mt-6"} aria-label={heading || "Posts"}>
      {heading && (
        <h2 className="mb-2 font-display text-2xl uppercase" style={{ color: "var(--fg)" }}>
          {heading}
        </h2>
      )}
      <ol className="divide-y divide-[var(--line)]">
        {posts.map((p) => (
          <li key={p.slug}>
            <RouteLink to={`#/blog/${p.slug}`} className="group flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:gap-6">
              <time dateTime={p.date} className="flex-shrink-0 font-mono text-xs md:w-28" style={{ color: "var(--muted)" }}>
                {formatDate(p.date)}
              </time>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl transition-colors group-hover:text-[var(--accent)]" style={{ color: "var(--fg)" }}>
                  {p.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                  {p.summary}
                </span>
                {(p.series || p.tags.length > 0) && (
                  <span className="mt-2 block font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                    {p.series || p.tags.join(" · ")}
                  </span>
                )}
              </span>
              <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>
                {p.minutes} min
              </span>
            </RouteLink>
          </li>
        ))}
      </ol>
    </section>
  )
}
