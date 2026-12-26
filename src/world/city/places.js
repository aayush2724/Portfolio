import { AVENUES, EDGE, KERB, STREETS, WALK, aveHalf, blocks, buildings, dice, strHalf } from "./plan"

// Every address a visitor can stop at, and the ground each landmark takes up. Plain data, no graphics.

const block = (i, j) => blocks.find((b) => b.i === i && b.j === j)
export const SITES = {
  About: block(3, 5), Projects: block(4, 3), Journal: block(1, 4), Journey: block(3, 1), Skills: block(5, 4),
  Awards: block(1, 3), Music: block(2, 5), Now: block(5, 3), Contact: block(7, 7),
}
const rect = (x, z, w, d) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]]
const oval = (x, z, rx, rz = rx, n = 20, from = 0) => Array.from({ length: n }, (_, k) => { const a = from - (k / n) * Math.PI * 2; return [x + Math.cos(a) * rx, z + Math.sin(a) * rz] })
export { oval, rect }

/** Landmark masses drawn with the city's facades: same shape as the entries of `buildings`. */
const mass = (key, floors, fronts, solids) => ({ key, floors, fronts, block: -1, solids: solids.map((s) => ({ fronts, shop: false, round: false, seed: key % 251, ...s })) })
const S = SITES
export const TWIST = { levels: 15, high: 11.7, turn: 0.105, y: 11 }
export const masses = [
  mass(9001, 4, "nsew", [ // museum: hall between two wings
    { poly: rect(S.Awards.x, S.Awards.z - 14, 40, 30), y0: 0, y1: 19, style: "blank", tint: "#d8cfbb", roof: "plain" },
    { poly: rect(S.Awards.x - 31, S.Awards.z - 14, 24, 26), y0: 0, y1: 14.5, style: "stone", tint: "#d3c7ae", roof: "none" },
    { poly: rect(S.Awards.x + 31, S.Awards.z - 14, 24, 26), y0: 0, y1: 14.5, style: "stone", tint: "#d3c7ae", roof: "none" },
  ]),
  mass(9002, 4, "nsew", [ // radio studio
    { poly: rect(S.Now.x - 9, S.Now.z - 10, 58, 30), y0: 0, y1: 16.4, style: "ribbon", tint: "#b7b1a5", roof: "plant", shop: true },
    { poly: oval(S.Now.x + 28, S.Now.z - 4, 12.5, 12.5, 28), y0: 0, y1: 23, style: "glass", tint: "#6f8f94", roof: "crown", round: true },
  ]),
  mass(9003, 3, "nsew", [ // bookshop
    { poly: rect(S.Journal.x, S.Journal.z - 13, 48, 26), y0: 0, y1: 15.2, style: "brick", tint: "#8f4a3a", roof: "none", shop: true },
  ]),
  mass(9004, 3, "nsew", [ // school: hall and two wings around a lawn
    { poly: rect(S.Skills.x, S.Skills.z - 20, 66, 18), y0: 0, y1: 15.2, style: "brick", tint: "#a5563f", roof: "none" },
    { poly: rect(S.Skills.x - 36, S.Skills.z - 9, 15, 40), y0: 0, y1: 11.8, style: "brick", tint: "#a5563f", roof: "none" },
    { poly: rect(S.Skills.x + 36, S.Skills.z - 9, 15, 40), y0: 0, y1: 11.8, style: "brick", tint: "#a5563f", roof: "none" },
  ]),
  mass(9006, 2, "", [ // the villa's glass rooms
    { poly: rect(S.About.x - 11.5, S.About.z - 15.6, 25, 10.6), y0: 0.4, y1: 4.1, style: "glass", tint: "#8a7a66", roof: "none", bare: true },
    { poly: rect(S.About.x - 15.2, S.About.z - 17, 18, 8.4), y0: 4.7, y1: 8.4, style: "glass", tint: "#8a7a66", roof: "none", bare: true },
  ]),
  mass(9005, 60, "nsew", [ // design lab: podium and a twisting tower
    { poly: rect(S.Projects.x, S.Projects.z - 3, 66, 46), y0: 0, y1: TWIST.y, style: "glass", tint: "#8a8f98", roof: "none", shop: true, awnings: false },
    ...Array.from({ length: TWIST.levels }, (_, k) => {
      const a = k * TWIST.turn, r = 17.5 * (1 - 0.018 * k), n = 24
      const poly = Array.from({ length: n }, (_, i) => {
        // A rounded square, turned a little further on every level.
        const t = -(i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = r / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2), x = c * q, z = s * q
        return [S.Projects.x + x * Math.cos(a) - z * Math.sin(a), S.Projects.z - 3 + x * Math.sin(a) + z * Math.cos(a)]
      })
      return { poly, y0: TWIST.y + k * TWIST.high, y1: TWIST.y + (k + 1) * TWIST.high, style: "glass", tint: "#5f7f9c", roof: k === TWIST.levels - 1 ? "crown" : "none", round: true, plain: k < TWIST.levels - 1 }
    }),
  ]),
]

export const PIER = { x: -150, half: 9, from: 199, to: 338, y: 2.2, wheel: 318 }
export const MARINA = { x: 215, z: 246, docks: [-34, 0, 34], y: 0.35, to: 300 }
export const CAFE = { x: 62, z: 208.5, w: 22, d: 12 }
export const LAKE = { x: S.Music.x, z: S.Music.z + 5, rx: 34, rz: 17 }
export const LIGHT = { x: S.Contact.x + 16, y: 34.7, z: S.Contact.z + 8 }

/** Solid things that are not buildings: { poly, y0, y1 } or { x, z, r, y0, y1 }. */
export const extrasSolid = (() => {
  const box = (x, z, w, d, y1 = 3, y0 = 0) => ({ poly: rect(x, z, w, d), y0, y1 }), disc = (x, z, r, y1 = 3) => ({ x, z, r, y0: 0, y1 })
  return [
    box(S.Journey.x, S.Journey.z - 14, 12, 12, 70), disc(S.Journey.x, S.Journey.z + 15, 7.2, 4), // clock tower, fountain
    box(S.Awards.x, S.Awards.z + 5.5, 38, 11, 4), disc(S.Awards.x, S.Awards.z + 24, 2.6, 8),
    box(S.Journal.x, S.Journal.z + 15, 15, 8, 5),
    disc(S.Skills.x, S.Skills.z + 8, 1.6, 12),
    { poly: oval(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 24), y0: -1, y1: 1 }, box(S.Music.x, S.Music.z - 23, 24, 10, 12),
    box(S.About.x - 10, S.About.z - 16, 30, 15, 9), box(S.About.x + 13, S.About.z - 9, 15, 22, 5), box(S.About.x - 11, S.About.z + 8, 19, 9, 0.6),
    disc(LIGHT.x, LIGHT.z, 6, 44), box(S.Contact.x - 14, S.Contact.z - 9, 17, 11, 7),
    box(CAFE.x, CAFE.z + 1, CAFE.w, CAFE.d, 5),
  ]
})()

/** Roadside billboards: x, height of the board's foot, z, turn, width. */
export const hoardings = [[-556, 17, 130, 0.35, 18], [-556, 17, -250, 0.3, 18], [-556, 17, -420, 2.8, 18], [548, 17, 40, -0.3, 18], [548, 17, -240, -0.3, 18], [-300, 17, -612, 0.25, 18], [240, 17, -612, -0.2, 18], [-505, 9, 150, 1.2, 12], [505, 9, -300, -1.2, 12], [505, 9, 130, -1.3, 12]]

/** Parasols with two loungers each, and lifeguard huts, all on dry sand and clear of the ways to the water. */
const clearOf = [[PIER.x, 26], [CAFE.x, 26], [MARINA.x, 58]]
export const parasols = (() => {
  const r = dice(71), out = []
  for (let x = -520; x < 530; x += 9.5) for (const z of [211, 219.5]) if (r.chance(0.62) && clearOf.every(([c, w]) => Math.abs(x - c) > w)) out.push({ x: x + r.range(-2, 2), z: z + r.range(-1.6, 1.6), turn: r.range(-0.5, 0.5), dye: r.int(0, 4) })
  return out
})()
export const huts = [-430, -290, -60, 330, 470].map((x) => ({ x, z: 224 }))
/** Lamps standing on the pier's deck. */
export const pierLamps = Array.from({ length: 12 }, (_, k) => (k < 8 ? { x: PIER.x + (k % 2 ? 7.6 : -7.6), z: 222 + Math.floor(k / 2) * 20, y: PIER.y } : { x: PIER.x + [-19, 19, -19, 19][k - 8], z: k < 10 ? 300 : 334, y: PIER.y }))

/** Parking spot beside the kerb of one side of a block: the marker sits here and cars arrive here. Whoever waits
 *  for you stands on the pavement a few steps ahead, where someone in the car can see them. */
const KERBSIDE = 2.5, AHEAD = 5.5
function bay(b, side, t) {
  const x = b.x0 - WALK + t * (b.w + WALK * 2), z = b.z0 - WALK + t * (b.d + WALK * 2)
  // Traffic keeps right, so each side of a block has one direction of travel.
  if (side === "s") return { x, z: STREETS[b.j + 1] - strHalf(b.j + 1) + KERBSIDE, angle: Math.PI / 2, door: { x: x - AHEAD, z: b.z1 + WALK * 0.7 }, side }
  if (side === "n") return { x, z: STREETS[b.j] + strHalf(b.j) - KERBSIDE, angle: -Math.PI / 2, door: { x: x + AHEAD, z: b.z0 - WALK * 0.7 }, side }
  if (side === "e") return { x: AVENUES[b.i + 1] - aveHalf(b.i + 1) + KERBSIDE, z, angle: Math.PI, door: { x: b.x1 + WALK * 0.7, z: z + AHEAD }, side }
  return { x: AVENUES[b.i] + aveHalf(b.i) - KERBSIDE, z, angle: 0, door: { x: b.x0 - WALK * 0.7, z: z - AHEAD }, side }
}
export const stopSpot = (name) => bay(SITES[name], "s", 0.5)
export const CAFE_SPOT = { x: CAFE.x, z: 187.4, angle: -Math.PI / 2, door: { x: CAFE.x + AHEAD, z: 192.4 }, side: "n" }
export const MARINA_SPOT = { x: MARINA.x, z: 187.4, angle: -Math.PI / 2, door: { x: MARINA.x + AHEAD, z: 192.4 }, side: "n" }

const KIND = { glass: "Glass tower", brick: "Brick lofts", stone: "Old bank", ribbon: "Office block", deco: "Deco tower", hotel: "Beach hotel", shed: "Warehouse", grid: "Apartments", blank: "Workshop" }
/** Ordinary buildings that hold a studio or a reading spot: spread out, and never next to another address. */
export function addresses(count) {
  const taken = [...Object.keys(SITES).map(stopSpot), CAFE_SPOT, MARINA_SPOT], out = []
  const order = buildings.map((b) => [dice(b.key + 3)(), b]).sort((a, b) => a[0] - b[0])
  for (const gap of [105, 88, 70, 50])
    for (const [, b] of order) {
      if (out.length === count) return out
      const home = blocks[b.block], side = [...b.fronts].find((f) => f === "s" || f === "n") || b.fronts[0], mid = side === "s" || side === "n" ? ((b.x0 + b.x1) / 2 - home.x0 + WALK) / (home.w + WALK * 2) : ((b.z0 + b.z1) / 2 - home.z0 + WALK) / (home.d + WALK * 2)
      const spot = bay(home, side, Math.min(0.8, Math.max(0.2, mid)))
      if (taken.some((t) => Math.hypot(t.x - spot.x, t.z - spot.z) < gap)) continue
      taken.push(spot)
      out.push({ ...spot, place: KIND[b.style], key: b.key })
    }
  return out
}
export { EDGE, KERB }
