// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import LookPanel from "./LookPanel"
import { LOOKS, NORMAL, getLook, setLook, wear } from "../lib/look"

beforeEach(() => {
  window.matchMedia = vi.fn(() => ({ matches: false, addListener() {}, addEventListener() {}, removeEventListener() {} }))
  setLook(NORMAL)
  wear()
})
afterEach(cleanup)
const open = () => act(() => window.dispatchEvent(new Event("open-look")))

it("changes the page at once, remembers it and goes back to normal", () => {
  render(<LookPanel />)
  expect(screen.queryByRole("dialog")).toBeNull()
  open()

  const look = (name) => screen.getByRole("button", { name: new RegExp(name + "$") })
  fireEvent.click(look("Terminal"))
  expect(look("Terminal").getAttribute("aria-pressed")).toBe("true")
  expect(document.documentElement.dataset.letters).toBe(LOOKS.Terminal.letters)

  fireEvent.click(screen.getByLabelText("Rain"))
  fireEvent.change(screen.getByLabelText("Car paint: any color"), { target: { value: "#123456" } })
  expect(look("Terminal").getAttribute("aria-pressed")).toBe("false")
  expect(JSON.parse(localStorage.getItem("aayush-text-look"))).toMatchObject({ letters: "mono", weather: "rain", paint: "#123456" })

  fireEvent.click(screen.getByRole("button", { name: "Back to normal" }))
  expect(getLook()).toEqual(NORMAL)
})

it("gives the keyboard back to the button it was opened from", () => {
  render(
    <>
      <button type="button">Customize</button>
      <LookPanel />
    </>
  )
  const button = screen.getByRole("button", { name: "Customize" })
  button.focus()
  open()
  expect(document.activeElement).toBe(screen.getByRole("dialog"))
  fireEvent.keyDown(window, { key: "Escape" })
  expect(document.activeElement).toBe(button)
})
