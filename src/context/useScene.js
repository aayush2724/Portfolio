import { useSyncExternalStore } from "react"
import { SECTION_ORDER } from "../data/places"

// Navigation and the quest log share a two-pixel strip across the viewport.
const subscribers = new Set()
let current = null, observer, mounts

function observeSections() {
  for (const id of SECTION_ORDER) {
    const section = document.getElementById(id)
    if (section) observer.observe(section)
  }
}

function watchMiddle() {
  observer?.disconnect()
  const inset = Math.max(0, Math.floor(window.innerHeight / 2) - 1)
  observer = new IntersectionObserver((entries) => {
    let next = current
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) next = target.id
      else if (next === target.id) next = null
    }
    if (next === current) return
    current = next
    subscribers.forEach((notify) => notify())
  }, { rootMargin: `-${inset}px 0px` })
  observeSections()
}

function subscribe(notify) {
  const main = document.getElementById("main")
  if (!main) return () => {}
  if (!subscribers.size) {
    watchMiddle()
    // Suspense inserts the remaining sections after the initial render.
    mounts = new MutationObserver(observeSections)
    mounts.observe(main, { childList: true })
    window.addEventListener("resize", watchMiddle)
  }
  subscribers.add(notify)
  return () => {
    subscribers.delete(notify)
    if (!subscribers.size) {
      observer.disconnect()
      mounts.disconnect()
      window.removeEventListener("resize", watchMiddle)
      current = null
    }
  }
}

const idle = () => () => {}
export function useScene(enabled) {
  return useSyncExternalStore(enabled ? subscribe : idle, () => enabled ? current : null)
}
