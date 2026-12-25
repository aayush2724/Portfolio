import { useLayoutEffect } from "react"
import { ArrowLeft, Palette } from "lucide-react"
import { useTopbar } from "../context/useTopbar"
import { PlaylistButton } from "./Playlist"
import SoundToggle from "./SoundToggle"

/** The top bar of a case study or a post: the way back, and Customize in the same corner as on the home page. */
export default function PageBar({ href, back }) {
  const path = window.location.pathname
  useLayoutEffect(() => {
    // Cancel any remaining wheel inertia from the previous page before paint.
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo({ top: 0, behavior: "instant" })
  }, [path])

  return (
    <nav aria-label="Primary" className="topbar page-bar" data-hidden={useTopbar()}>
      <div>
        <a href="/#hero" aria-label="Aayush Kumar, to the home page" className="wordmark">
          Aayush<i>.</i>
        </a>
        <a href={href} className="btn">
          <ArrowLeft size={18} strokeWidth={1.75} /> {back}
        </a>
      </div>
      <div className="topbar-end">
        <PlaylistButton compact />
        <SoundToggle className="btn icon" />
        <button type="button" className="btn" onClick={() => window.dispatchEvent(new Event("open-look"))} aria-label="Customize" title="Change how this page looks">
          <Palette size={18} strokeWidth={1.75} /> <span>Customize</span>
        </button>
      </div>
    </nav>
  )
}
