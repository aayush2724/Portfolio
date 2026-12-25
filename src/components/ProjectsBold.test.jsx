// @vitest-environment jsdom
import { expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import ProjectsBold from "./ProjectsBold"

vi.mock("./ProjectStage", () => ({ default: ({ project }) => <h3>{project.title}</h3>, webpSrcSet: () => null }))
vi.mock("./SectionHead", () => ({ default: () => null }))
vi.mock("./CaseStudyModal", () => ({ default: () => null }))

it("keeps the selected project and keyboard focus in sync and recovers from empty searches", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }))
  HTMLUListElement.prototype.scrollTo = vi.fn()
  const view = render(<ProjectsBold />)
  try {
    const buttons = view.container.querySelectorAll(".lineup li button")
    const last = buttons[buttons.length - 1]
    fireEvent.keyDown(buttons[0], { key: "End" })
    expect(document.activeElement).toBe(last)
    expect(last.getAttribute("aria-current")).toBe("true")
    expect(screen.getByRole("heading").textContent).toBe(last.textContent)
    const search = screen.getByRole("searchbox")
    fireEvent.change(search, { target: { value: last.textContent.toLowerCase() } })
    expect(screen.getByRole("heading").textContent).toBe(last.textContent)
    fireEvent.change(search, { target: { value: "no such project" } })
    expect(screen.getByRole("status").textContent).toBe("No matches")
    fireEvent.click(screen.getByText("Show all projects"))
    expect(screen.getByRole("heading").textContent).toBe(buttons[0].textContent)
  } finally {
    view.unmount()
    delete HTMLUListElement.prototype.scrollTo
    vi.unstubAllGlobals()
  }
})
