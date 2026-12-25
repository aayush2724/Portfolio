// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { cleanup, render, screen, fireEvent } from "@testing-library/react"
import QuestDock from "./QuestDock"
import { POSTS } from "../data/posts"
import { parseRoute } from "../lib/route"

// Through the real router, so the two cannot drift apart again.
const routeFor = (path) => parseRoute(new URL(path, "https://site.test"))

vi.mock("../context/useScene", () => ({ useScene: () => null }))
vi.mock("./Radar", () => ({ default: () => null }))

afterEach(() => {
  cleanup()
  localStorage.removeItem("aayush-text-progress")
})

it("rewards a skill filter and a real blog post once across visits", () => {
  const view = render(<QuestDock route={{ name: "home" }} />)
  const filter = () =>
    fireEvent(window, new CustomEvent("filter-projects", { detail: { skills: ["Python"] } }))
  filter()
  filter()
  expect(screen.getByText("Level 1 · 100 XP")).toBeTruthy()
  view.rerender(<QuestDock route={routeFor("/blog/missing")} />)
  expect(screen.getByText("Level 1 · 100 XP")).toBeTruthy()
  const post = routeFor(`/blog/${POSTS[0].slug}`)
  view.rerender(<QuestDock route={post} />)
  view.unmount()
  render(<QuestDock route={post} />)
  expect(screen.getByText("Level 2 · 200 XP")).toBeTruthy()
})
