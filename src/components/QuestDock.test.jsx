// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { cleanup, render, screen, fireEvent } from "@testing-library/react"
import QuestDock from "./QuestDock"
import { POSTS } from "../data/posts"

vi.mock("./Dock", () => ({ useScene: () => null }))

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
  expect(screen.getByText("LVL 01 · 100 XP")).toBeTruthy()
  view.rerender(<QuestDock route={{ name: "blog", slug: "missing" }} />)
  expect(screen.getByText("LVL 01 · 100 XP")).toBeTruthy()
  const post = { name: "blog", slug: POSTS[0].slug }
  view.rerender(<QuestDock route={post} />)
  view.unmount()
  render(<QuestDock route={post} />)
  expect(screen.getByText("LVL 02 · 200 XP")).toBeTruthy()
})
