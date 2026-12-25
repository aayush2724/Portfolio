// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { legacyPath, onLinkClick, parseRoute } from "./route"

const at = (url) => new URL(url, "https://site.test")

afterEach(() => {
  document.body.innerHTML = ""
  window.history.replaceState(null, "", "/")
})

it("reads every kind of address", () => {
  expect(parseRoute(at("/"))).toEqual({ name: "home", anchor: "hero" })
  expect(parseRoute(at("/#world"))).toEqual({ name: "island" })
  expect(parseRoute(at("/#world/projects"))).toEqual({ name: "island", place: "projects" })
  expect(parseRoute(at("/#projects"))).toEqual({ name: "home", anchor: "projects" })
  expect(parseRoute(at("/#github"))).toEqual({ name: "home", anchor: "stats" })
  expect(parseRoute(at("/work/deskguard"))).toEqual({ name: "work", id: "deskguard" })
  expect(parseRoute(at("/work/deskguard#usage"))).toEqual({ name: "work", id: "deskguard" })
  expect(parseRoute(at("/blog"))).toEqual({ name: "blog", id: null })
  expect(parseRoute(at("/blog/a-post/"))).toEqual({ name: "blog", id: "a-post" })
})

it("forwards links shared in the old style, and nothing else", () => {
  expect(legacyPath(at("/#/work/deskguard"))).toBe("/work/deskguard")
  expect(legacyPath(at("/#/blog/"))).toBe("/blog")
  expect(legacyPath(at("/#/blog/a-post"))).toBe("/blog/a-post")
  expect(legacyPath(at("/#projects"))).toBeNull()
  expect(legacyPath(at("/#//evil.test/work/x"))).toBeNull()
  expect(legacyPath(at("/blog#/work/x"))).toBeNull()
})

it("takes over plain clicks between pages and leaves the rest to the browser", () => {
  const moved = vi.fn()
  window.addEventListener("popstate", moved)
  // Last listener: records whether the click was taken, and stops jsdom trying to navigate.
  let taken
  const last = (e) => {
    taken = e.defaultPrevented
    e.preventDefault()
  }
  document.addEventListener("click", onLinkClick)
  document.addEventListener("click", last)
  const click = (html, init = {}) => {
    document.body.innerHTML = html
    document.body.firstChild.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }))
    return taken
  }

  expect(click('<a href="/privacy">x</a>')).toBe(false)
  expect(click('<a href="https://other.test/work/x">x</a>')).toBe(false)
  expect(click('<a href="/work/x" target="_blank">x</a>')).toBe(false)
  expect(click('<a href="/work/x">x</a>', { ctrlKey: true })).toBe(false)
  expect(click('<a href="/#projects">x</a>')).toBe(false) // same page: a normal anchor
  expect(moved).not.toHaveBeenCalled()

  expect(click('<a href="/work/x">x</a>')).toBe(true)
  expect(window.location.pathname).toBe("/work/x")
  expect(click('<a href="/#projects">x</a>')).toBe(true)
  expect(window.location.pathname + window.location.hash).toBe("/#projects")
  expect(moved).toHaveBeenCalledTimes(2)

  window.removeEventListener("popstate", moved)
  document.removeEventListener("click", onLinkClick)
  document.removeEventListener("click", last)
})
