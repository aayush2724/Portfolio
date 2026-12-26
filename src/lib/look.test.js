// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest"
import { CHOICES, COLORS, GROUNDS, LOOKS, NORMAL, accents, checked, contrast, getLook, lookNamed, setLook, strip, wear } from "./look"

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
beforeEach(() => {
  window.matchMedia = vi.fn(() => ({ matches: false }))
  localStorage.clear()
})

it("keeps every colour readable on every ground, the awkward ones included", () => {
  const all = [...Object.keys(COLORS), ...Object.values(LOOKS).map((l) => l.color ?? NORMAL.color), "#000000", "#ffffff", "#808080", "#0000ff", "#ffff00", "#7a0000"]
  for (const ground in GROUNDS)
    for (const color of all) {
      const { accent, ink } = accents(color, ground), page = GROUNDS[ground][1].split(" ").map(Number)
      expect(contrast(rgb(accent), page), `${color} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(rgb(accent), rgb(ink)), `ink on ${color}, ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
})

it("defaults to snow while respecting saved weather", () => {
  expect(checked(null).weather).toBe("snow")
  expect(checked({ weather: "clear" }).weather).toBe("clear")
  expect(checked({ weather: "rain" }).weather).toBe("rain")
})

it("ignores whatever does not belong in a saved look", () => {
  expect(checked(null)).toEqual(NORMAL)
  expect(checked({ color: "url(evil)", paint: 7, ground: "constructor", letters: "comic", motion: "off" })).toEqual({ ...NORMAL, motion: "off" })
})

it("only makes looks out of settings that exist, and leaves size and motion to the visitor", () => {
  for (const name in LOOKS) {
    const look = lookNamed(name)
    expect(checked(look)).toEqual({ ...look, size: NORMAL.size, motion: NORMAL.motion })
    expect(look).not.toHaveProperty("motion")
  }
  expect(Object.keys(CHOICES).every((key) => NORMAL[key] in CHOICES[key])).toBe(true)
})

it("is worn by the page only while the text version is open, and remembered", () => {
  const root = document.documentElement
  setLook({ letters: "mono", color: "#5fd0ff" })
  expect(root.dataset.letters).toBeUndefined()
  wear()
  expect(root.dataset.letters).toBe("mono")
  expect(root.dataset.motion).toBe("full")
  expect(root.style.getPropertyValue("--accent")).toBe("#5fd0ff")
  setLook({ motion: "calm" })
  expect(root.dataset.motion).toBe("calm")
  strip()
  expect(root.getAttributeNames().filter((n) => n.startsWith("data-"))).toEqual([])
  expect(root.style.length).toBe(0)
  expect(JSON.parse(localStorage.getItem("aayush-text-look"))).toEqual(getLook())
})
