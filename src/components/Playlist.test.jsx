// @vitest-environment jsdom
import { expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import Playlist from "./Playlist"

it("keeps the queue playing after closing, wraps around and frees local URLs", () => {
  const revoke = vi.fn()
  vi.stubGlobal("URL", { createObjectURL: (file) => "blob:" + file.name, revokeObjectURL: revoke })
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {})
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue()
  const view = render(<Playlist />)
  try {
    const dialog = view.container.querySelector("dialog")
    dialog.open = true
    expect(screen.queryByRole("link")).toBeNull()
    const input = screen.getByLabelText("Choose songs for the drive")
    const files = ["first.mp3", "second.mp3"].map((name) => new File([], name))
    fireEvent.change(input, { target: { files } })
    const player = screen.getByLabelText("first.mp3")
    expect(player.loop).toBe(false)
    dialog.open = false
    fireEvent.ended(player)
    expect(player.src).toBe("blob:second.mp3")
    expect(revoke).toHaveBeenCalledWith("blob:first.mp3")
    fireEvent.ended(player)
    expect(player.src).toBe("blob:first.mp3")
    expect(play).toHaveBeenCalledTimes(3)
    fireEvent.error(player)
    expect(player.src).toBe("blob:second.mp3")
    fireEvent.error(player)
    expect(screen.getByText(/None of these files/)).toBeTruthy()
    expect(play).toHaveBeenCalledTimes(4)
    fireEvent.change(input, { target: { files: files.slice(1) } })
    expect(player.loop).toBe(true)
    view.unmount()
    expect(revoke).toHaveBeenLastCalledWith("blob:second.mp3")
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
