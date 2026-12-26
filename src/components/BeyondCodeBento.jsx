import { useRef, useState } from "react"
import { useInView } from "framer-motion"
import Reveal from "./Reveal"
import SectionHead from "./SectionHead"
import Strings from "./Strings"
import { useNowPlaying } from "../context/useNowPlaying"
import { formatRelative } from "../data/nowPlaying"
import { safeHref, safeImageSrc } from "../lib/safeUrl"

function NowPlaying() {
  const ref = useRef(null)
  const inView = useInView(ref, { margin: "400px 0px" })
  const { recent, live, at } = useNowPlaying({ active: inView })
  const [broken, setBroken] = useState(null)
  const track = live || recent
  const art = track?.art && track.art !== broken ? safeImageSrc(track.art) : null
  const href = track?.url && safeHref(track.url)
  const label = live ? "Playing now" : recent?.playedAt ? `Last played ${formatRelative(recent.playedAt)}` : "Recently played"

  return (
    <div ref={ref} className="panel playing" data-live={Boolean(inView && live)}>
      {art ? <img src={art} alt="" width={96} height={96} loading="lazy" decoding="async" onError={() => setBroken(track.art)} /> : <span className="vinyl" aria-hidden="true" />}
      <div>
        <h3>{label}</h3>
        {track ? <>
          <b>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{track.title}</a> : track.title}</b>
          <p>{[track.artist, track.album].filter(Boolean).join(" · ")}</p>
          {live && recent && (recent.title !== live.title || recent.artist !== live.artist) && <p>Previously · {recent.title}</p>}
        </> : <p>{at ? "No recent listen available." : "Loading my latest listen…"}</p>}
        <small><a href="https://listenbrainz.org/user/aayush2724/" target="_blank" rel="noopener noreferrer">ListenBrainz ↗</a></small>
      </div>
      <span className="bars" data-live={Boolean(inView && live)} aria-hidden="true"><i /><i /><i /></span>
    </div>
  )
}

export default function BeyondCodeBento() {
  return (
    <section id="life" className="scene">
      <SectionHead id="life" title="Beyond code" />
      <div className="column">
        <Reveal className="life-cards">
          <p>I’ve been learning <em>Stairway to Heaven</em> on guitar for over a year. I’m still chasing a clean take.</p>
          <NowPlaying />
        </Reveal>
        <Strings />
      </div>
    </section>
  )
}
