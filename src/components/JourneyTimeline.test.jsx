// @vitest-environment jsdom
import { expect, it, vi } from "vitest"
import { render, fireEvent, within } from "@testing-library/react"
import JourneyTimeline from "./JourneyTimeline"
import { MILESTONES } from "../data/milestones"

vi.mock("./SectionHead", () => ({ default: () => null }))

it("jumps by year and cycles through every illustrated stage in the dialog", () => {
  const view = render(<JourneyTimeline />)
  const dialog = view.container.querySelector("dialog")
  dialog.showModal = () => dialog.setAttribute("open", "")
  view.container.querySelector(".journey-cards").scrollTo = vi.fn()
  fireEvent.click(view.getByText("2026"))
  expect(view.getByText("2026").getAttribute("aria-pressed")).toBe("true")
  fireEvent.click(view.container.querySelector(".journey-card"))
  for (const milestone of [...MILESTONES, MILESTONES[0]]) {
    expect(within(dialog).getByRole("heading").textContent).toBe(milestone.title)
    expect(dialog.querySelector("img").getAttribute("src")).toBe(milestone.image)
    fireEvent.click(within(dialog).getByLabelText("Next stage"))
  }
  view.unmount()
})
