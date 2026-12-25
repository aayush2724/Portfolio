import { describe, it, expect } from "vitest"
import { searchPortfolio } from "./portfolioScript"

const first = () => 0 // deterministic: always the first greeting / fallback

describe("scripted portfolio guide (offline fallback)", () => {
  it("greets", () => {
    expect(searchPortfolio("hello", first)).toMatch(/PortfolioBot/)
    expect(searchPortfolio("His tech stack?", first)).toMatch(/toolkit/)
  })

  it("answers a project by keyword with its repo link", () => {
    const out = searchPortfolio("tell me about deskguard", first)
    expect(out).toMatch(/\*\*DeskGuard\*\*/)
    expect(out).toMatch(/github\.com\/aayush2724\/DeskGuard/)
  })

  it("covers both internship projects", () => {
    expect(searchPortfolio("what did you do at HSH?", first)).toMatch(/Translog.*Sunwai/s)
  })

  it("lists every AI project for the panel's suggested question", () => {
    const out = searchPortfolio("Explore my AI/ML projects.", first)
    for (const name of ["Auralis", "Translog", "Argus", "AlgoVision", "MindFlow", "MedVerify"]) expect(out).toContain(name)
    // On a project's page the panel puts that project's name first.
    expect(searchPortfolio("DeskGuard Explore my AI/ML projects.", first)).toBe(out)
    expect(searchPortfolio("Auralis how does the AI work?", first)).toMatch(/^\*\*Auralis\*\*/)
  })

  it("describes the backend work for the panel's suggested question", () => {
    const out = searchPortfolio("Explain my backend engineering work.", first)
    for (const name of ["Translog", "Auralis", "DeskGuard", "AlgoVision"]) expect(out).toContain(`**${name}**`)
    expect(searchPortfolio("DeskGuard what does the backend use?", first)).toMatch(/^\*\*DeskGuard\*\*/)
  })

  it("keeps to work, skills and technology", () => {
    for (const q of [
      "What kind of music does Aayush like?",
      "What’s his favourite band?",
      "What is Aayush like as a person?",
      "Does he play guitar?",
      "DeskGuard What are his hobbies outside coding?", // asked on a project's page
    ]) expect(searchPortfolio(q, first)).toMatch(/^I only cover Aayush's work/)
    for (const q of ["Which projects involve music?", "Beatzy Can it detect guitar chords?"]) expect(searchPortfolio(q, first)).toMatch(/^\*\*Beatzy\*\*/)
    expect(searchPortfolio("Is he open to internships?", first)).toMatch(/open to remote internships/)
    const invites = [0, 0.5, 0.99].map((n) => searchPortfolio("hi", () => n))
    for (const out of [...invites, searchPortfolio("What is Aayush building right now?", first), searchPortfolio("why do you code?", first)])
      expect(out).not.toMatch(/guitar|stairway|college life/i)
  })

  it("answers LeetCode questions from synced stats", () => {
    expect(searchPortfolio("what are your leetcode stats", first)).toMatch(/problems solved|LeetCode/)
  })

  it("falls back on unknown questions", () => {
    const out = searchPortfolio("what is the airspeed of a swallow", first)
    expect(out).toMatch(/projects|LeetCode|hackathon/i)
  })

  it("is deterministic for a fixed rng", () => {
    expect(searchPortfolio("hi", first)).toBe(searchPortfolio("hi", first))
  })
})
