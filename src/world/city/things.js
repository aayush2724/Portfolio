import { CAFE, SITES as S, huts, parasols, pierLamps } from "./places"
import { dice } from "./plan"
import { furnish } from "./furnish"
import { LOOKOUT, roadLamps } from "./land"
import { boxes, cargo } from "./port"

const PARASOL = ["#d8432f", "#2f7ea8", "#e0a02c", "#1f8f7a", "#d96a94"]
const G0 = 0.16

/** Every lamp, tree, bench and box in the world, by kind. The picture and the collisions share these lists. */
export const things = (() => {
  const things = furnish()
  const r = dice(300), put = (kind, x, z, turn = 0, more = {}) => things[kind].push({ x, y: G0, z, turn, ...more })
  const grove = (kind, list, cx, cz) => list.forEach(([x, z]) => put(kind, cx + x, cz + z, r() * 6, { kind: r.int(0, 2), scale: r.range(0.9, 1.25) }))
  grove("tree", [[-38, -24], [-26, -26], [-38, 4], [-34, 22], [36, -26], [38, -4], [34, 22], [22, 26], [-20, 26], [-22, 8], [22, 6]], S.Journey.x, S.Journey.z)
  grove("tree", [[-40, 14], [-28, 20], [40, 14], [28, 20], [-40, 26], [40, 26]], S.Awards.x, S.Awards.z)
  grove("tree", [[-38, 8], [-30, 20], [30, 20], [38, 8], [-14, 24], [14, 24]], S.Journal.x, S.Journal.z)
  grove("tree", [[-18, 2], [18, 2], [-20, 20], [12, 22], [-34, 24], [-28, 14]], S.Skills.x, S.Skills.z)
  grove("tree", [[-41, -22], [-30, -26], [-20, -20], [40, -8], [41, 6], [40, 22], [-41, 18], [-39, -4], [22, 28], [-24, 29], [0, 29], [18, -26]], S.Music.x, S.Music.z)
  grove("palm", [[-24, 20], [-32, 14], [20, 18], [24, 6], [-38, -20], [30, -20], [34, 12], [-30, 22]], S.About.x, S.About.z)
  grove("palm", [[-32, 24], [-20, 25], [20, 25], [32, 24]], S.Projects.x, S.Projects.z)
  grove("palm", [[-36, 20], [-24, 22], [-4, 20], [-38, -18]], S.Contact.x, S.Contact.z)
  for (const [name, spots] of Object.entries({ Journey: [[-14, 15], [14, 15], [0, 27], [-24, -4], [24, -4]], Awards: [[-10, 22], [10, 22], [-24, 26], [24, 26]], Journal: [[-11, 22], [11, 22], [-26, 14], [26, 14]], Skills: [[-5, 16], [5, 16], [-5, 0], [5, 0]], Music: [[-37, 10], [36, 14], [-16, -20], [16, -20], [0, 26.5]], About: [[-3.5, 20], [2, 12], [16.5, 24]], Contact: [[0, 18], [-14, 2]] }))
    for (const [dx, dz] of spots) put("globe", S[name].x + dx, S[name].z + dz)
  for (const [name, dx, dz, t] of [["Journey", -11, 15, Math.PI / 2], ["Journey", 11, 15, -Math.PI / 2], ["Journey", 0, 26, Math.PI], ["Journal", 0, 24, Math.PI], ["Music", -10, 26.5, Math.PI], ["Music", 10, 26.5, Math.PI], ["Skills", -5, 12, Math.PI / 2], ["Skills", 5, 12, -Math.PI / 2], ["Contact", 2, 14, -0.6]]) put("bench", S[name].x + dx, S[name].z + dz, t)
  for (let k = 0; k < 6; k++) things.table.push({ x: CAFE.x - 9 + k * 3.6, y: 0.3, z: CAFE.z - 7.6, turn: k * 1.1 })

  things.globe.push(...pierLamps)
  for (const a of [0.35, 1.2, 1.95, 2.8, 4.6, 5.6]) things.globe.push({ x: LOOKOUT.x + Math.cos(a) * 12.4, y: LOOKOUT.y, z: LOOKOUT.z + Math.sin(a) * 12.4 })
  things.lampTwin.push(...roadLamps())
  things.container.push(...boxes, ...cargo)
  things.parasol = parasols.map((p) => ({ ...p, y: -0.35, tint: PARASOL[p.dye] }))
  things.hut = huts.map((h) => ({ ...h, y: -0.65 }))
  return things
})()
