import { useSyncExternalStore } from "react"

/**
 * How the text version looks: the visitor's own choices, kept in this browser.
 * `wear` puts them on <html>, where components/text.css reads them, and `strip`
 * takes them off again, so the city and the static pages keep their own look.
 */
const KEY = "aayush-text-look"

/** Colours of the page. Any other colour can be picked too; `accents` makes it readable. */
export const COLORS = {
  "#ffb43a": "Street lamp",
  "#ff7d5c": "Coral",
  "#ff7ab8": "Neon pink",
  "#b99bff": "Lilac",
  "#5fd0ff": "Ice blue",
  "#4fe0b0": "Mint",
  "#c9e04f": "Lime",
  "#ece8de": "Chrome",
}
/** Paints for the car in the pictures. The first is the one it was photographed in. */
export const PAINTS = {
  "": "Sunset red",
  "#c97a12": "Gold",
  "#1f8f74": "Mint",
  "#0f7aa6": "Ocean",
  "#2456c4": "Midnight",
  "#6a35d8": "Violet",
  "#b03a9c": "Magenta",
  "#76808c": "Silver",
}
/** What the page is made of, as the channels of its background. */
export const GROUNDS = {
  ink: ["Ink", "12 14 18"],
  plum: ["Plum", "21 13 26"],
  harbor: ["Harbor", "8 19 30"],
  pine: ["Pine", "10 21 17"],
  black: ["Black", "0 0 0"],
  paper: ["Paper", "241 237 228"],
}
/** Everything with a handful of settings: the words on the buttons, by value. */
export const CHOICES = {
  time: { night: "Night", day: "Day" },
  weather: { clear: "Clear", rain: "Rain", snow: "Snow" },
  letters: { clash: "Clash", inter: "Inter", serif: "Serif", mono: "Mono" },
  corners: { sharp: "Sharp", soft: "Soft", round: "Round" },
  size: { normal: "Normal", large: "Large", larger: "Larger" },
  motion: { auto: "Auto", full: "Full", calm: "Calm", off: "Off" },
}
export const NORMAL = { color: "#ffb43a", paint: "", ground: "ink", time: "night", weather: "snow", letters: "clash", corners: "soft", size: "normal", motion: "auto" }

/** Ready-made looks. Text size and motion are about the visitor, not the look, so none of these touches them. */
export const LOOKS = {
  Sunset: {},
  Neon: { weather: "clear", color: "#ff7ab8", paint: "#6a35d8", ground: "plum", corners: "round" },
  Harbor: { color: "#5fd0ff", paint: "#0f7aa6", ground: "harbor", weather: "rain" },
  Terminal: { weather: "clear", color: "#4fe0b0", paint: "#1f8f74", ground: "black", letters: "mono", corners: "sharp" },
  Daylight: { weather: "clear", color: "#c2410c", ground: "paper", time: "day" },
  Editorial: { weather: "clear", color: "#1c1a16", paint: "#76808c", ground: "paper", time: "day", letters: "serif", corners: "sharp" },
}
export const lookNamed = (name) => {
  const { size: _size, motion: _motion, ...rest } = NORMAL
  return { ...rest, ...LOOKS[name] }
}

const HEX = /^#[0-9a-f]{6}$/i
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")
const light = (rgb) => {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The colour as words can wear it on this ground (4.5 to 1 at least), and the ink that can be written on it. */
export function accents(color, ground) {
  const page = GROUNDS[ground][1].split(" ").map(Number), to = light(page) > 0.4 ? 0 : 255
  let rgb = channels(color)
  for (let i = 0; i < 40 && contrast(rgb, page) < 4.6; i++) rgb = rgb.map((v) => v + (to - v) * 0.06)
  const inks = [[4, 3, 2], [255, 255, 255]] // one of the two always reaches 4.5
  return { accent: toHex(rgb), ink: toHex(contrast(rgb, inks[0]) > contrast(rgb, inks[1]) ? inks[0] : inks[1]) }
}

/** Only values this page knows, whatever is in storage. */
export function checked(saved) {
  const look = { ...NORMAL }
  if (HEX.test(saved?.color)) look.color = saved.color.toLowerCase()
  if (HEX.test(saved?.paint)) look.paint = saved.paint.toLowerCase()
  if (Object.hasOwn(GROUNDS, saved?.ground ?? "")) look.ground = saved.ground
  for (const key in CHOICES) if (Object.hasOwn(CHOICES[key], saved?.[key] ?? "")) look[key] = saved[key]
  return look
}
function load() {
  try {
    return checked(JSON.parse(localStorage.getItem(KEY)))
  } catch {
    return { ...NORMAL }
  }
}

let look = load(), worn = false
const listeners = new Set()
const calmDevice = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function wear() {
  worn = true
  const root = document.documentElement, { accent, ink } = accents(look.color, look.ground)
  root.dataset.text = "" // the text version is on screen
  for (const key of ["ground", "time", "weather", "letters", "corners", "size"]) root.dataset[key] = look[key]
  root.dataset.motion = look.motion !== "auto" ? look.motion : calmDevice() ? "off" : "full"
  const set = { "--bg-rgb": GROUNDS[look.ground][1], "--accent": accent, "--accent-rgb": channels(accent).join(" "), "--accent-ink": ink, "--paint": look.paint || "transparent" }
  for (const name in set) root.style.setProperty(name, set[name])
  window.dispatchEvent(new Event("look")) // for context/motion.js
}
export function strip() {
  worn = false
  const root = document.documentElement
  for (const key of ["text", "ground", "time", "weather", "letters", "corners", "size", "motion"]) delete root.dataset[key]
  for (const name of ["--bg-rgb", "--accent", "--accent-rgb", "--accent-ink", "--paint"]) root.style.removeProperty(name)
  window.dispatchEvent(new Event("look"))
}

/** Where the pictures of the city are for this time of day. */
export const pictures = (time) => (time === "day" ? "/city/day/" : "/city/")

export const getLook = () => look
export function setLook(patch) {
  look = checked({ ...look, ...patch })
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    /* The look lasts for this visit only. */
  }
  if (worn) wear()
  listeners.forEach((tell) => tell())
}
const subscribe = (tell) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}
export const useLook = () => useSyncExternalStore(subscribe, getLook)
