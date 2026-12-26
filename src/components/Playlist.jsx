import { useEffect, useRef, useState } from "react"
import { Disc3, Music2, Pause, X } from "lucide-react"
import "./playlist.css"

const theme = "/bay-after-hours.mp3"

export function MusicToggle() {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const player = document.getElementById("portfolio-audio")
    if (!player) return
    const sync = () => setPlaying(!player.paused)
    sync()
    player.addEventListener("play", sync)
    player.addEventListener("pause", sync)
    return () => {
      player.removeEventListener("play", sync)
      player.removeEventListener("pause", sync)
    }
  }, [])
  const label = playing ? "Pause music" : "Play music"
  return (
    <button type="button" className="music-toggle" data-playing={playing} title={label} aria-label={label} onClick={() => {
      const player = document.getElementById("portfolio-audio")
      if (player.paused) player.play().catch(() => document.getElementById("drive-playlist")?.showModal())
      else player.pause()
    }}>
      {playing ? <Pause size={16} fill="currentColor" /> : <Music2 size={17} />}
    </button>
  )
}

export function PlaylistButton({ compact = false, onOpen }) {
  return (
    <button type="button" className={compact ? "btn icon" : "quiet-link"} aria-label="Playlist" title="Playlist" aria-haspopup="dialog" onClick={() => {
      onOpen?.()
      document.getElementById("drive-playlist").showModal()
    }}>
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
    if (!file) {
      audio.current.src = theme
      return
    }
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
          <div><strong>{file ? "Your playlist" : "Bay After Hours"}</strong><small>{file ? "From this device" : "Original instrumental · 0:48"}</small></div>
        </div>
        {file && (
          <select aria-label="Current song" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {queue.map((track, i) => <option key={i} value={i}>{i + 1}. {track.name}</option>)}
          </select>
        )}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- Instrumental music or user-selected local tracks. */}
        <audio id="portfolio-audio" ref={audio} preload="none" controls aria-label={file?.name || "Bay After Hours"} loop={queue.length <= 1}
          onEnded={() => { if (file) setIndex((index + 1) % queue.length) }}
          onPlaying={() => {
            failed.current = 0
            setError("")
          }}
          onError={() => {
            if (!file) { setError("The track couldn’t load. Check your connection or choose a local song."); return }
            // A full pass without playback means the entire queue is unreadable.
            if (++failed.current < queue.length) setIndex((index + 1) % queue.length)
            else setError("None of these files could play. Choose different audio files.")
          }} />
        {error && <small role="alert">{error}</small>}
        <small>Close the player to keep listening as you read or drive.</small>
        <label>Choose songs from this device
          <input aria-label="Choose songs for the drive" type="file" multiple accept="audio/*" onChange={(event) => {
            const files = Array.from(event.target.files)
            if (!files.length) return
            failed.current = 0
            setIndex(0)
            setQueue(files)
            event.target.value = ""
          }} />
        </label>
        {file && <button className="mix-reset" type="button" onClick={() => {
          setQueue([])
          setIndex(0)
          setError("")
        }}>Back to Bay After Hours</button>}
      </div>
    </dialog>
  )
}
