/** The site's addresses: /work/:id, /blog and /blog/:slug; every section of the portfolio is a hash on /. /#world/:section is the 3D city, at that section's place. */
const PAGE = /^\/(work|blog)(?:\/([\w-]+))?\/?$/

/** Links shared before pages had their own address: /#/work/x is now /work/x. */
export function legacyPath({ pathname, hash }) {
  const path = hash.slice(1).replace(/\/$/, "")
  return pathname === "/" && PAGE.test(path) ? path : null
}

export function parseRoute({ pathname, hash }) {
  const page = PAGE.exec(pathname)
  if (page) return { name: page[1], id: page[2] || null }
  const city = /^#world(?:\/([\w-]*))?$/.exec(hash)
  if (city) return { name: "island", place: city[1] || undefined }
  return { name: "home", anchor: !hash ? "hero" : hash === "#github" ? "stats" : hash.slice(1) }
}

/** Go to another page of the site without reloading it. */
export function navigate(to) {
  window.history.pushState(null, "", to)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

/** Plain clicks on links to another of our pages become in-app navigation; everything else is the browser's. */
export function onLinkClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.target.closest?.("a[href]")
  if (!a || a.target || a.hasAttribute("download") || a.origin !== window.location.origin) return
  if (a.pathname === window.location.pathname || !(a.pathname === "/" || PAGE.test(a.pathname))) return
  e.preventDefault()
  navigate(a.pathname + a.search + a.hash)
}
