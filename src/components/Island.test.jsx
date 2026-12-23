// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import Island from "./Island"

vi.mock("@react-three/fiber", () => ({ Canvas: ({ children }) => <div>{children}</div> }))
vi.mock("../three/DriveWorld", () => ({ default: ({ board, vessel, driver, car, parked }) => <div>
  <output data-testid="vessel">{vessel || "car"}</output>
  <output data-testid="look">{driver.character} {driver.hair}</output>
  <output data-testid="x">{car.current.x}</output>
  <output data-testid="parked">{JSON.stringify(parked)}</output>
  <output data-testid="position">{car.current.z}</output>
  <button onClick={() => board("boat")}>Dock model: board boat</button>
  <button onClick={() => board("jet ski")}>Dock model: board jet ski</button>
</div> }))

beforeEach(() => {
  localStorage.clear()
  HTMLDialogElement.prototype.showModal = function () {
    // Browsers without the newer no-op behaviour throw here.
    if (this.open) throw new DOMException("already open", "InvalidStateError")
    this.setAttribute("open", "")
  }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open") }
})
afterEach(cleanup)

it("boards either dock model, hides walking mode at sea, and returns to accessible dock boarding controls", () => {
  render(<Island visit={{ playing: true, sound: false, car: { x: 17.7, z: 3, speed: 0, angle: 0 } }} saveVisit={() => {}} />)
  for (const kind of ["boat", "jet ski"]) {
    fireEvent.click(screen.getByRole("button", { name: `Dock model: board ${kind}` }))
    expect(screen.getByTestId("vessel").textContent).toBe(kind)
    expect(Number(screen.getByTestId("position").textContent)).toBeGreaterThan(170)
    expect(screen.queryByRole("button", { name: "Walk" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Dock & walk" }))
    expect(screen.getByTestId("vessel").textContent).toBe("car")
    expect(Number(screen.getByTestId("position").textContent)).toBeLessThan(130)
    expect(screen.queryByRole("group", { name: "Marina boarding" })).toBeNull()
    expect(screen.getByText("On foot · WASD to walk · F to return to car")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByRole("button", { name: "Car", exact: true })).toBeTruthy()
    fireEvent.keyDown(window, { key: "m" })
    expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /^About/ }))
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(Number(screen.getByTestId("position").textContent)).toBeLessThan(0)
    fireEvent.click(screen.getByRole("button", { name: "City map", exact: true }))
    fireEvent.click(screen.getByRole("button", { name: "Boat & jet ski rental" }))
    fireEvent.click(screen.getByRole("button", { name: `Board ${kind}`, exact: true }))
    expect(screen.getByTestId("vessel").textContent).toBe(kind)
    fireEvent.click(screen.getByRole("button", { name: "Dock & walk" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  }
})

it("selects each new girl driver and keeps her appearance under a custom player name", () => {
  render(<Island saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Choose driver" }))
  for (const [name, hair] of [["Mira", "ponytail"], ["Isha", "braids"], ["Luna", "bob"]]) {
    fireEvent.click(screen.getByRole("button", { name, exact: true }))
    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), { target: { value: "Alex" } })
    expect(screen.getByTestId("look").textContent).toBe(`${name} ${hair}`)
  }
  fireEvent.click(screen.getByRole("button", { name: "Enter world →" }))
  expect(screen.getByTestId("look").textContent).toBe("Luna bob")
})

it("preserves sea vehicle mode when visiting the text portfolio and returning", () => {
  const saveVisit = vi.fn()
  const view = render(<Island visit={{ playing: true, sound: false, car: { x: 17.7, z: 3, speed: 0, angle: 0 } }} saveVisit={saveVisit} />)
  fireEvent.click(screen.getByRole("button", { name: "Dock model: board jet ski" }))
  fireEvent.click(screen.getAllByRole("link", { name: "Text version" })[0])
  const saved = saveVisit.mock.calls[0][0]
  expect(saved.vessel).toBe("jet ski")
  view.unmount()
  render(<Island visit={saved} saveVisit={saveVisit} />)
  expect(screen.getByTestId("vessel").textContent).toBe("jet ski")
  fireEvent.keyDown(window, { key: "f" })
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual({ x: 17.7, z: 3, angle: 0, speed: 0 })
  fireEvent.click(screen.getByRole("button", { name: "Car", exact: true }))
  expect(Number(screen.getByTestId("position").textContent)).toBe(3)
  expect(screen.getByTestId("parked").textContent).toBe("null")
  fireEvent.keyDown(window, { key: "m" })
  expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: /^About/ }))
  expect(screen.getByTestId("vessel").textContent).toBe("car")
  expect(Number(screen.getByTestId("position").textContent)).toBeLessThan(0)
})

it("recovers old visits stranded at sea without a vehicle to the shore", () => {
  render(<Island visit={{ playing: true, sound: false, car: { x: 112, z: 200, speed: 0, angle: 0 } }} saveVisit={() => {}} />)
  expect(Number(screen.getByTestId("position").textContent)).toBe(128)
  fireEvent.keyDown(window, { key: "m" })
  expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
})

it("keeps the already parked car when boarding on foot", () => {
  const parked = { x: 112, z: 128, angle: 1, speed: 0 }
  render(<Island visit={{ playing: true, sound: false, parked, car: { x: 112, z: 128, angle: 0, speed: 0 } }} saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Dock model: board jet ski" }))
  fireEvent.keyDown(window, { key: "f" })
  expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual(parked)
  expect(Math.abs(Number(screen.getByTestId("x").textContent) - parked.x)).toBeGreaterThanOrEqual(3)
  expect(Number(screen.getByTestId("position").textContent)).toBe(128)
  expect(screen.queryByRole("dialog")).toBeNull()
})

it("reboards from the on-foot marina button without keyboard input or moving the parked car", () => {
  const parked = { x: 80, z: 128, angle: 1, speed: 0 }
  render(<Island visit={{ playing: true, sound: false, parked, car: { x: 112, z: 128, angle: 0, speed: 0 } }} saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Dock model: board jet ski" }))
  fireEvent.click(screen.getByRole("button", { name: "Dock & walk" }))
  for (const kind of ["boat", "jet ski"]) {
    fireEvent.click(screen.getByRole("button", { name: "Open marina" }))
    expect(screen.getByRole("dialog", { name: "Marina" })).toBeTruthy()
    expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual(parked)
    fireEvent.click(screen.getByRole("button", { name: `Board ${kind} →` }))
    expect(screen.getByTestId("vessel").textContent).toBe(kind)
    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Dock & walk" }))
    expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual(parked)
    expect(screen.queryByRole("dialog")).toBeNull()
  }
  fireEvent.click(screen.getByRole("button", { name: "Car", exact: true }))
  expect(Number(screen.getByTestId("x").textContent)).toBe(parked.x)
  expect(Number(screen.getByTestId("position").textContent)).toBe(parked.z)
})

it("opens achievements and scores straight from the pause menu", () => {
  render(<Island visit={{ playing: true, sound: false, car: { x: 32, z: 11, speed: 0, angle: 0 } }} saveVisit={() => {}} />)
  for (const [button, panel] of [["Achievements", "Achievements"], ["Top XP", "Leaderboard"]]) {
    fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    const menu = within(screen.getByRole("dialog", { name: "Paused" }))
    fireEvent.click(menu.getByRole("button", { name: button }))
    expect(screen.getByRole("dialog", { name: panel })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
  }
})

it("keeps your place when you change driver or back out of it", () => {
  render(<Island visit={{ playing: true, sound: false, car: { x: 60, z: 33, speed: 0, angle: 0 } }} saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Pause" }))
  fireEvent.click(screen.getByRole("button", { name: "Change driver" }))
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(screen.getByTestId("x").textContent).toBe("60")
  fireEvent.click(screen.getByRole("button", { name: "Pause" }))
  fireEvent.click(screen.getByRole("button", { name: "Change driver" }))
  fireEvent.click(screen.getByRole("button", { name: "Nova" }))
  fireEvent.click(screen.getByRole("button", { name: "Enter world →" }))
  expect(screen.getByTestId("look").textContent).toContain("Nova")
  expect(screen.getByTestId("x").textContent).toBe("60")
})
