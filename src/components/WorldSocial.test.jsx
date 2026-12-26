// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

vi.mock("../lib/assistantClient", () => ({ API_URL: "https://api.example" }))

import WorldSocial from "./WorldSocial"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Pixel Café message form", () => {
  it("sends the message in place and shows confirmation", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal("fetch", fetch)
    render(<WorldSocial panel="Coffee shop" name="Racer" found={[]} />)

    await userEvent.type(screen.getByLabelText("Your email"), "visitor@example.com")
    await userEvent.type(screen.getByLabelText("What could I improve about my work or portfolio?"), "Add more project details.")
    await userEvent.click(screen.getByRole("button", { name: "Send message" }))

    expect(fetch).toHaveBeenCalledWith("https://api.example/api/v1/contact", expect.objectContaining({ method: "POST" }))
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      name: "Racer",
      email: "visitor@example.com",
      message: "Add more project details.",
    })
    expect((await screen.findByRole("status")).textContent).toContain("Message sent")
  })
})
