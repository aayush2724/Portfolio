import { useEffect } from "react"
import { HOME_META, SITE_URL } from "../data/pages"

function apply({ title, description, path }) {
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute("content", description)
  document.querySelector('link[rel="canonical"]')?.setAttribute("href", SITE_URL + path)
}

/** Title, description and canonical address while a page is open; the home page's come back when it closes. */
export function usePageMeta({ title, description, path }) {
  useEffect(() => {
    apply({ title, description, path })
    return () => apply(HOME_META)
  }, [title, description, path])
}
