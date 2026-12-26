import { useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUp } from "lucide-react"
import { MD_CTX, readmeHeadings, renderMarkdown } from "./GithubReadme"
import { POSTS, getPost } from "../data/posts"
import { formatDate } from "../data/content"
import { BLOG_META, postMeta } from "../data/pages"
import { usePageMeta } from "../lib/pageMeta"
import PageBar from "./PageBar"
import ReadingCat from "./ReadingCat"
import SectionHead from "./SectionHead"
import Shot from "./Shot"
import BlogTimeline from "./BlogTimeline"
import BlogScenario from "./BlogScenario"
import BlogReadingGuide from "./BlogReadingGuide"
import { BLOG_SCENARIOS } from "../data/blogScenarios"
import "./pages.css"

/** The blog, served at /blog (index) and /blog/:slug (post). */
export default function BlogPage({ slug }) {
  const post = slug ? getPost(slug) : null
  const articleRef = useRef(null)

  usePageMeta(post ? postMeta(post) : slug ? { ...BLOG_META, title: "Post not found — Aayush Kumar" } : BLOG_META)

  const bar = <PageBar href={slug ? "/blog" : "/#now"} back={slug ? "All posts" : "Portfolio"} />

  if (slug && !post) {
    return (
      <main id="main" tabIndex={-1} className="scene page">
        {bar}
        <Shot name="rain" eager />
        <div className="column lost">
          <h1 className="big-title">Post not found</h1>
          <p>There is no post at this address. These are all of them:</p>
          <PostList />
        </div>
      </main>
    )
  }

  if (!post) {
    return (
      <main id="main" tabIndex={-1} className="scene page">
        {bar}
        <SectionHead id="blog" as="h1" title="Blog" aside="Engineering notes on production systems, application security, and what I’m building." />
        <div className="column">
          <BlogIndex />
        </div>
      </main>
    )
  }

  const scenario = BLOG_SCENARIOS[post.slug]

  return (
    <main id="main" tabIndex={-1} className="scene page">
      {bar}
      <div className="column">
        <article className="post" ref={articleRef}>
          <BlogReadingGuide key={"guide-" + post.slug} articleRef={articleRef} />
          <header key={"head-" + post.slug} className="post-top">
            <p>
              <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.minutes} min read
            </p>
            <h1 className="post-title" tabIndex={-1}>{post.title}</h1>
            {post.summary && <p className="head-aside">{post.summary}</p>}
            {post.tags.length > 0 && (
              <ul className="tags" aria-label="Tags">
                {post.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </header>
          {scenario && (
            <picture className="journal-art">
              <source media="(max-width: 680px)" srcSet={`/blog/${scenario.cover}-small.webp`} />
              <img src={`/blog/${scenario.cover}.webp`} alt={scenario.alt} width="1440" height="810" decoding="async" />
            </picture>
          )}
          <ArticleContents key={"contents-" + post.slug} body={post.body} />
          <div className="blog-body">{renderMarkdown(post.body, { ...MD_CTX, anchors: true })}</div>
          {scenario && <BlogScenario key={post.slug} scenario={scenario} />}
          <button type="button" className="quiet-link story-end" onClick={() => {
            articleRef.current.querySelector("h1").focus({ preventScroll: true })
            window.scrollTo({ top: 0 })
          }}>
            <ReadingCat /> Back to top <ArrowUp size={16} />
          </button>
        </article>
        {post.series ? <SeriesNavigation post={post} /> : <PostList heading="More posts" posts={POSTS.filter((p) => p.slug !== post.slug).slice(0, 3)} />}
      </div>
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
        <div role="group" aria-label="Filter posts by series" className="segments blog-filter">
          {["", ...SERIES].map((name) => (
            <button key={name} type="button" aria-pressed={series === name} onClick={() => setSeries(name)}>
              {name || "All posts"}
            </button>
          ))}
        </div>
      )}
      {TRANSLOG.length > 0 && series === "Translog" && <BlogTimeline posts={TRANSLOG} />}
      <p role="status" className="sr-only">
        {posts.length} posts
      </p>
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
    <details className="panel contents">
      <summary>In this article</summary>
      <ul>
        {headings.map(({ slug, text }) => (
          <li key={slug}>
            <button type="button" onClick={() => jump(slug)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

const small = (post) => BLOG_SCENARIOS[post.slug] && `/blog/${BLOG_SCENARIOS[post.slug].cover}-small.webp`

function SeriesNavigation({ post }) {
  const series = POSTS.filter((item) => item.series === post.series).reverse()
  const index = series.findIndex((item) => item.slug === post.slug)
  const before = series[index - 1], after = series[index + 1]
  if (!before && !after) return null

  return (
    <nav aria-label={`${post.series} posts`} className="neighbours">
      {before && (
        <a href={`/blog/${before.slug}`}>
          {small(before) && <img src={small(before)} alt="" loading="lazy" decoding="async" />}
          <span>
            <small>
              <ArrowLeft size={16} strokeWidth={1.75} /> Before this in {post.series}
            </small>
            <b>{before.title}</b>
          </span>
        </a>
      )}
      {after && (
        <a href={`/blog/${after.slug}`}>
          {small(after) && <img src={small(after)} alt="" loading="lazy" decoding="async" />}
          <span>
            <small>
              Next in {post.series} <ArrowRight size={16} strokeWidth={1.75} />
            </small>
            <b>{after.title}</b>
          </span>
        </a>
      )}
    </nav>
  )
}

function PostList({ heading, posts = POSTS }) {
  if (!posts.length) return null
  return (
    <section className="posts" aria-label={heading || "Posts"}>
      {heading && <h2>{heading}</h2>}
      <ol>
        {posts.map((p) => (
          <li key={p.slug}>
            <a href={`/blog/${p.slug}`}>
              {small(p) && <img src={small(p)} alt="" loading="lazy" decoding="async" />}
              <span>
                <b>{p.title}</b>
                <span>{p.summary}</span>
                <small>
                  <time dateTime={p.date}>{formatDate(p.date)}</time>, {p.minutes} min{(p.series || p.tags.length > 0) && ` · ${p.series || p.tags.join(", ")}`}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}
