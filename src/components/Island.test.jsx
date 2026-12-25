// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import Island from "./Island"
import Playlist from "./Playlist"
import { ashore, canMove, stops } from "../three/drive"
import { BERTH } from "../world/play/boats"

const about = stops.find((s) => s.name === "About"), street = { x: 7.65, z: 60, angle: 0, speed: 0 }
const gauge = { mode: "car", speed: 0, share: 0, gear: 1, rpm: 0, gas: 0, nitro: 1, boost: 0, slip: 0, drift: 0, x: 0, y: 0, z: 0, angle: 0, view: 0, hour: 16, rain: 0, wet: 0, wind: 0, kind: "road", area: "Downtown" }
const at = (id) => Number(screen.getByTestId(id).textContent)

let broken = false
vi.mock("../three/DriveWorld", () => ({ default: ({ board, vessel, driver, car, parked, race, feel, onFrame }) => { if (broken) throw new Error("no 3D"); return <div>
  <output data-testid="vessel">{vessel || "car"}</output>
  <output data-testid="look">{driver.character} {driver.hair}</output>
  <output data-testid="race">{race ? `${race.id}: ${race.rivals.map((r) => r.name).join(", ")}` : "none"}</output>
  <output data-testid="x">{car.current.x}</output>
  <output data-testid="feel">{feel.steer} {feel.look}</output>
  <output data-testid="parked">{JSON.stringify(parked)}</output>
  <output data-testid="position">{car.current.z}</output>
  <button onClick={() => board("boat")}>Dock model: board boat</button>
  <button onClick={() => board("jet ski")}>Dock model: board jet ski</button>
  <button onClick={() => onFrame({ ...gauge, sounds: [], result: [{ name: "Zee", ride: "Violet Comet", time: 100 }, { name: "", me: true, time: 101.5 }] })}>Cross the line</button>
</div> } }))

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

it("boards either dock model, hides walking mode at sea, and steps ashore on the dock", () => {
  render(<Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} />)
  for (const kind of ["boat", "jet ski"]) {
    fireEvent.click(screen.getByRole("button", { name: `Dock model: board ${kind}` }))
    expect(screen.getByTestId("vessel").textContent).toBe(kind)
    expect(at("position")).toBe(BERTH[kind].z)
    expect(screen.queryByRole("button", { name: "Walk" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Dock & walk" }))
    expect(screen.getByTestId("vessel").textContent).toBe("car")
    expect(at("position")).toBe(ashore().z)
    expect(screen.queryByRole("group", { name: "Marina boarding" })).toBeNull()
    expect(screen.getByText("On foot · WASD to walk · F to return to car")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByRole("button", { name: "Car", exact: true })).toBeTruthy()
    fireEvent.keyDown(window, { key: "m" })
    expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /^About/ }))
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(at("position")).toBe(about.z)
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
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${name}`) }))
    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), { target: { value: "Alex" } })
    expect(screen.getByTestId("look").textContent).toBe(`${name} ${hair}`)
  }
  fireEvent.click(screen.getByRole("button", { name: "Enter world →" }))
  expect(screen.getByTestId("look").textContent).toBe("Luna bob")
})

it("preserves sea vehicle mode when visiting the text portfolio and returning", () => {
  const saveVisit = vi.fn()
  const view = render(<Island visit={{ playing: true, sound: false, car: street }} saveVisit={saveVisit} />)
  fireEvent.click(screen.getByRole("button", { name: "Dock model: board jet ski" }))
  fireEvent.click(screen.getAllByRole("link", { name: "Text version" })[0])
  const saved = saveVisit.mock.calls[0][0]
  expect(saved.vessel).toBe("jet ski")
  view.unmount()
  render(<Island visit={saved} saveVisit={saveVisit} />)
  expect(screen.getByTestId("vessel").textContent).toBe("jet ski")
  fireEvent.keyDown(window, { key: "f" })
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual(street)
  fireEvent.click(screen.getByRole("button", { name: "Car", exact: true }))
  expect(at("position")).toBe(street.z)
  expect(screen.getByTestId("parked").textContent).toBe("null")
  fireEvent.keyDown(window, { key: "m" })
  expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: /^About/ }))
  expect(screen.getByTestId("vessel").textContent).toBe("car")
  expect(at("position")).toBe(about.z)
})

it("brings visits stranded at sea or inside a building back to the start", () => {
  render(<Island visit={{ playing: true, sound: false, car: { x: 112, z: 500, speed: 0, angle: 0 } }} saveVisit={() => {}} />)
  expect(at("position")).toBe(128)
  expect(canMove(at("x"), at("position"))).toBe(true)
  fireEvent.keyDown(window, { key: "m" })
  expect(screen.getByRole("dialog", { name: "City map" })).toBeTruthy()
})

it("keeps the already parked car when boarding on foot", () => {
  const parked = { ...street, angle: 1 }
  render(<Island visit={{ playing: true, sound: false, parked, car: street }} saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Dock model: board jet ski" }))
  fireEvent.keyDown(window, { key: "f" })
  expect(JSON.parse(screen.getByTestId("parked").textContent)).toEqual(parked)
  expect(at("x")).toBe(ashore().x)
  expect(at("position")).toBe(ashore().z)
  expect(screen.queryByRole("dialog")).toBeNull()
})

it("reboards from the on-foot marina button without keyboard input or moving the parked car", () => {
  const parked = { ...street, angle: 1 }
  render(<Island visit={{ playing: true, sound: false, parked, car: { ...street, z: 70 } }} saveVisit={() => {}} />)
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
  render(<Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} />)
  for (const [button, panel] of [["Achievements", "Achievements"], ["Top XP", "Leaderboard"]]) {
    fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    const menu = within(screen.getByRole("dialog", { name: "Paused" }))
    fireEvent.click(menu.getByRole("button", { name: button }))
    expect(screen.getByRole("dialog", { name: panel })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
  }
})

it("keeps your place when you change driver or back out of it", () => {
  render(<Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} />)
  fireEvent.click(screen.getByRole("button", { name: "Pause" }))
  fireEvent.click(screen.getByRole("button", { name: "Change driver" }))
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(at("position")).toBe(street.z)
  fireEvent.click(screen.getByRole("button", { name: "Pause" }))
  fireEvent.click(screen.getByRole("button", { name: "Change driver" }))
  fireEvent.click(screen.getByRole("button", { name: /^Nova/ }))
  fireEvent.click(screen.getByRole("button", { name: "Enter world →" }))
  expect(screen.getByTestId("look").textContent).toContain("Nova")
  expect(at("position")).toBe(street.z)
})

it("opens music from the driving controls and returns to the same drive", () => {
  render(<><Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} /><Playlist /></>)
  fireEvent.click(screen.getByRole("button", { name: "Drive music" }))
  const playlist = screen.getByRole("dialog", { name: "Playlist" })
  fireEvent.keyDown(window, { key: "g" })
  expect(screen.queryByRole("dialog", { name: "Races" })).toBeNull()
  playlist.close()
  fireEvent(playlist, new Event("close"))
  fireEvent.keyDown(window, { key: "g" })
  expect(screen.getByRole("dialog", { name: "Races" })).toBeTruthy()
})

it("runs a race against three others, keeps the best time and lets you race again or drive on", () => {
  render(<Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} />)
  const race = () => screen.getByTestId("race").textContent
  fireEvent.keyDown(window, { key: "g" })
  fireEvent.click(within(screen.getByRole("dialog", { name: "Races" })).getByRole("button", { name: /^Downtown circuit/ }))
  expect(race()).toBe("city: Zee, Sky, Isha")
  // No walking off, map jumps or second race in the middle of one.
  for (const key of ["f", "m", "g"]) fireEvent.keyDown(window, { key })
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(screen.getByTestId("parked").textContent).toBe("null")
  fireEvent.click(screen.getByRole("button", { name: "Cross the line" }))
  const result = within(screen.getByRole("dialog", { name: "Race result" }))
  expect(result.getByText("2nd place")).toBeTruthy()
  expect(result.getByText("+1.50")).toBeTruthy()
  expect(JSON.parse(localStorage.getItem("aayush-island-records")).races).toEqual({ city: { time: 101.5, place: 2 } })
  fireEvent.click(result.getByRole("button", { name: "Race again" }))
  expect(race()).toBe("city: Zee, Sky, Isha")
  fireEvent.click(screen.getByRole("button", { name: "Cross the line" }))
  fireEvent.click(screen.getByRole("button", { name: "Drive on" }))
  expect(race()).toBe("none")
  expect(screen.queryByRole("dialog")).toBeNull()
})

it("goes back to the title, not to dead controls, when the city stops for good", () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  const page = <Island visit={{ playing: true, sound: false, car: street }} saveVisit={() => {}} />, { rerender } = render(page)
  broken = true
  rerender(<Island {...page.props} />)
  broken = false
  expect(screen.getByRole("alert").textContent).toMatch(/couldn’t finish loading/)
  expect(screen.getByText("Technical details")).toBeTruthy()
  expect(screen.getByText("no 3D")).toBeTruthy()
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Aayush Kumar")
  expect(screen.getByRole("link", { name: "Text version" })).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Pause" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Retry on Low" }))
  expect(screen.queryByRole("alert")).toBeNull()
  expect(screen.getByRole("button", { name: "Choose driver" })).toBeTruthy()
  expect(localStorage.getItem("aayush-island-graphics")).toBeNull()
  vi.restoreAllMocks()
})

it("lets the visitor set how strongly the wheel and the camera answer, and remembers it", () => {
  const visit = { playing: true, sound: false, car: street }, { unmount } = render(<Island visit={visit} saveVisit={() => {}} />)
  fireEvent.keyDown(window, { key: "Escape" })
  fireEvent.change(screen.getByRole("slider", { name: /Steering/ }), { target: { value: "70" } })
  fireEvent.change(screen.getByRole("slider", { name: /Camera/ }), { target: { value: "150" } })
  expect(screen.getByTestId("feel").textContent).toBe("0.7 1.5")
  unmount()
  render(<Island visit={visit} saveVisit={() => {}} />)
  expect(screen.getByTestId("feel").textContent).toBe("0.7 1.5")
  fireEvent.keyDown(window, { key: "Escape" })
  fireEvent.click(screen.getByRole("button", { name: "Back to normal" }))
  expect(screen.getByTestId("feel").textContent).toBe("1 1")
  localStorage.setItem("aayush-island-feel", '{"steer":99,"look":"x"}')
  cleanup()
  render(<Island visit={visit} saveVisit={() => {}} />)
  expect(screen.getByTestId("feel").textContent).toBe("1 1")
})
