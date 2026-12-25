import { useEffect, useRef, useState } from "react"
import { Disc3, Music2, X } from "lucide-react"
import "./playlist.css"

export function PlaylistButton({ compact = false }) {
  return (
    <button type="button" className={compact ? "btn icon" : "quiet-link"} aria-label="Playlist" title="Playlist" aria-haspopup="dialog" onClick={() => document.getElementById("drive-playlist").showModal()}>
      <Music2 size={18} /> {!compact && "Playlist"}
    </button>
  )
}

// Lives above the route switch so entering the city never replaces the audio element.
export default function Playlist() {
  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [error, setError] = useState("")
  const failed = useRef(0)
  const audio = useRef(null)
  const file = queue[index]

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const player = audio.current
    player.src = url
    setError("")
    player.play().catch((e) => {
      if (player.src === url && e.name === "NotAllowedError") setError("Press play to start the music.")
    })
    return () => {
      player.pause()
      URL.revokeObjectURL(url)
    }
  }, [file])

  return (
    <dialog id="drive-playlist" data-lenis-prevent="" aria-label="Playlist">
      <form method="dialog">
        <h2>Playlist</h2>
        <button aria-label="Close playlist"><X size={20} /></button>
      </form>
      <div className="drive-mix">
        <div className="mix-cover">
          <Disc3 size={44} strokeWidth={1.3} aria-hidden="true" />
          <div><strong>Night drive</strong><small>Play music from this device</small></div>
        </div>
        <label>Choose songs for the drive
          <input type="file" multiple accept="audio/*" onChange={(event) => {
            const files = Array.from(event.target.files)
            if (!files.length) return
            failed.current = 0
            setIndex(0)
            setQueue(files)
          }} />
        </label>
        {file ? (
          <>
            <select aria-label="Current song" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
              {queue.map((track, i) => <option key={i} value={i}>{i + 1}. {track.name}</option>)}
            </select>
            {/* eslint-disable-next-line jsx-a11y/media-has-caption -- Only plays visitor-selected local audio without a supplied caption track. */}
            <audio ref={audio} controls aria-label={file.name} loop={queue.length === 1}
              onEnded={() => setIndex((index + 1) % queue.length)}
              onPlaying={() => {
                failed.current = 0
                setError("")
              }}
              onError={() => {
                // A full pass without playback means the entire queue is unreadable.
                if (++failed.current < queue.length) setIndex((index + 1) % queue.length)
                else setError("None of these files could play. Choose different audio files.")
              }} />
            {error && <small role="alert">{error}</small>}
          </>
        ) : <small>Select one or more audio files. Close this window to keep listening while you drive or race. Your songs repeat until you pause or reload.</small>}
      </div>
    </dialog>
  )
}
