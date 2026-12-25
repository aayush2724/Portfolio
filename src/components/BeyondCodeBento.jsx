import { useRef, useState } from "react"
import { useInView } from "framer-motion"
import Reveal, { Stagger, StaggerItem } from "./Reveal"
import SectionHead from "./SectionHead"
import Strings from "./Strings"
import { useNowPlaying } from "../context/useNowPlaying"
import { formatRelative } from "../data/nowPlaying"
import { safeHref, safeImageSrc } from "../lib/safeUrl"

/** What the card shows until ListenBrainz has a first listen. */
const FALLBACK_TRACK = { title: "Stairway to Heaven", artist: "Led Zeppelin", album: "Led Zeppelin IV (1971)" }

/**
 * Live now-playing from ListenBrainz (see data/nowPlaying.js for the plumbing).
 * Polling runs only while the card is near the viewport.
 */
function NowPlaying() {
  const ref = useRef(null)
  const inView = useInView(ref, { margin: "200px 0px" })
  const { track } = useNowPlaying({ active: inView })
  const [artBroken, setArtBroken] = useState(false)

  const shown = track || FALLBACK_TRACK
  const live = Boolean(track?.nowPlaying)
  const art = !artBroken && shown.art ? safeImageSrc(shown.art) : null
  const href = shown.url ? safeHref(shown.url) : null
  const label = !track ? "On repeat" : live ? "Playing now" : shown.playedAt ? `Last played ${formatRelative(shown.playedAt)}` : "Last played"

  return (
    <div ref={ref} className="panel playing">
      {/* A record until a scrobble brings a cover. */}
      {art ? <img key={art} src={art} alt="" width={96} height={96} loading="lazy" decoding="async" onError={() => setArtBroken(true)} /> : <span className="vinyl" aria-hidden="true" />}
      <div>
        <h3>{label}</h3>
        <b>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {shown.title}
            </a>
          ) : (
            shown.title
          )}
        </b>
        <p>{[shown.artist, shown.album].filter(Boolean).join(", ")}</p>
        {/* Attribution only once something really came from ListenBrainz, not for the fallback */}
        {track && (
          <small>
            From{" "}
            <a href="https://listenbrainz.org/user/aayush2724/" target="_blank" rel="noopener noreferrer">
              ListenBrainz
            </a>
          </small>
        )}
      </div>
      <span className="bars" data-live={live} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}

export default function BeyondCodeBento() {
  return (
    <section id="life" className="scene">
      <SectionHead id="life" title="Beyond code" />
      <div className="column">
        <Reveal>
          <blockquote className="quote">
            <p>“Music is the space between the notes”</p>
            <footer>Claude Debussy, reminding me that beauty lives in the pauses</footer>
          </blockquote>
        </Reveal>
        <Strings />
        <Stagger className="life-cards">
          <StaggerItem>
            <NowPlaying />
          </StaggerItem>
          <StaggerItem>
            <div className="panel">
              <h3>Fun fact</h3>
              <p>Over a year into learning Stairway to Heaven, and it still humbles me</p>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="panel">
              <h3>How I work</h3>
              <p>
                I write software the way I play guitar, <em>with passion, precision, and a bit of improvisation.</em>
              </p>
            </div>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  )
}
