import { expect, it } from "vitest"
import { canMove, pointsOfInterest, stops } from "../three/drive.js"
import { groundAt } from "../world/play/solids.js"
import { BLOG, PLACES, SECTIONS, along, wayLength } from "./places"

// The text version must not load the city's code, so it carries its own copy of these numbers.
it("names, colours and places every section where the city has it", () => {
  const inCity = { about: "About", projects: "Projects", blog: "Journal", journey: "Journey", skills: "Skills", achievements: "Awards", life: "Music", now: "Now", contact: "Contact" }
  for (const [id, name] of Object.entries(inCity)) {
    const stop = stops.find((s) => s.name === name)
    expect(PLACES[id]).toMatchObject({ place: stop.place, color: stop.color, spot: [stop.x, stop.z] })
  }
  for (const id of ["stats", "play", "approach"]) {
    const point = pointsOfInterest.find((p) => p.name === PLACES[id].place)
    expect(PLACES[id].color).toBe(point.color)
  }
  expect(Object.keys(PLACES)).toHaveLength(Object.keys(inCity).length + 3)
})

it("has room for a car at every place", () => {
  for (const { id, spot: [x, z] } of [...SECTIONS, BLOG].filter((s) => s.place)) expect(canMove(x, z, 1.4, groundAt(x, z, 60).y), id).toBe(true)
})

it("joins the streets from one place to the next", () => {
  const driven = SECTIONS.filter((s) => s.place)
  driven.slice(1).forEach(({ way, spot }, i) => {
    expect(way[0]).toEqual(driven[i].spot)
    expect(way.at(-1)).toEqual(spot)
  })
})

it("follows a way and turns with it", () => {
  const way = [[0, 0], [0, -100], [50, -100]]
  expect(wayLength(way)).toBe(150)
  expect(along(way, 40)).toMatchObject({ x: 0, z: -40 })
  expect(along(way, 40).angle).toBeCloseTo(0)
  expect(along(way, 125)).toMatchObject({ x: 25, z: -100 })
  expect(along(way, 125).angle).toBeCloseTo(-Math.PI / 2) // east is a right turn from north
  expect(along(way, 999)).toMatchObject({ x: 50, z: -100 })
})
