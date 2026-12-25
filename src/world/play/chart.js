import { LOOKOUT, SHORE, land, ribbons } from "../city/land"
import { CAFE, LAKE, MARINA, PIER, masses } from "../city/places"
import { AVENUES, STREETS, WALK, aveHalf, blocks, buildings, strHalf } from "../city/plan"
import { SHIP } from "../city/port"

// The city drawn from above, for the radar and the map. North is up, one unit is one metre.

export const AREA = { x: -640, z: -980, w: 1360, h: 1560 }
const INK = { sea: "#14303f", shallow: "#1d4657", sand: "#8a7b5a", land: "#2a322f", road: "#69727c", block: "#2f363d", lawn: "#33503c", house: "#48525d", mark: "#6d7986", ring: "#9aa5b1", hill: "#a39877", wood: "#8f7453" }

export function chart(scale = 1) {
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(AREA.w * scale), height: Math.round(AREA.h * scale) }), g = canvas.getContext("2d")
  if (!g) return canvas // a test page has no canvas
  g.scale(scale, scale)
  g.translate(-AREA.x, -AREA.z)
  const area = (colour, x0, z0, x1, z1, r = 0) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x0, z0, x1 - x0, z1 - z0, r); g.fill() }
  const line = (colour, width, points) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); points.forEach(([x, , z]) => g.lineTo(x, z)); g.stroke() }
  g.lineJoin = g.lineCap = "round"

  area(INK.sea, AREA.x, AREA.z, AREA.x + AREA.w, AREA.z + AREA.h)
  area(INK.shallow, AREA.x, 190, 600, SHORE + 34)
  area(INK.land, AREA.x, AREA.z, 640, 200)
  area(INK.sand, AREA.x, 198, 590, SHORE)
  // Light from the north-west gives the hills their shape. Painted small and stretched, so the slopes stay soft.
  const step = 14, slope = Object.assign(document.createElement("canvas"), { width: Math.ceil(AREA.w / step), height: Math.ceil(AREA.h / step) }), pen = slope.getContext("2d")
  for (let i = 0; i < slope.width; i++)
    for (let j = 0; j < slope.height; j++) {
      const x = AREA.x + i * step, z = AREA.z + j * step, y = land(x, z)
      if (z > 190 || y < 0.3) continue
      const k = Math.max(-1, Math.min(1, (land(x + step, z + step) - land(x - step, z - step)) / 26)), v = 1.02 - k * 0.42 + Math.min(y, 220) / 700
      pen.fillStyle = `rgba(${48 * v},${60 * v},${50 * v},${Math.min(1, y / 4)})`
      pen.fillRect(i, j, 1, 1)
    }
  g.drawImage(slope, AREA.x, AREA.z, slope.width * step, slope.height * step)

  area(INK.road, AVENUES[0] - 8, STREETS[0] - 7, AVENUES[8] + 8, STREETS[8] + 10, 6)
  area(INK.road, 492, -430, 634, 190)
  for (const b of blocks) area("hla".includes(b.code) || b.special === "light" ? INK.lawn : INK.block, b.x0 - WALK, b.z0 - WALK, b.x1 + WALK, b.z1 + WALK, 5)
  g.fillStyle = INK.house
  const shape = (poly) => { g.beginPath(); poly.forEach(([x, z]) => g.lineTo(x, z)); g.fill() }
  for (const b of buildings) shape(b.solids[0].poly)
  g.fillStyle = INK.mark
  for (const b of masses) for (const s of b.solids) if (s.y0 < 1) shape(s.poly)
  g.fillStyle = INK.shallow
  g.beginPath()
  g.ellipse(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 0, 0, 7)
  g.fill()

  area(INK.wood, PIER.x - PIER.half, PIER.from, PIER.x + PIER.half, PIER.to)
  area(INK.wood, PIER.x - 21, PIER.to - 42, PIER.x + 21, PIER.to, 3)
  area(INK.wood, CAFE.x - 17, CAFE.z - 9, CAFE.x + 17, CAFE.z + 9, 2)
  area(INK.wood, MARINA.x - 42, 223, MARINA.x + 42, 229)
  area(INK.wood, MARINA.x - 3, 200, MARINA.x + 3, 226)
  for (const d of MARINA.docks) area(INK.wood, MARINA.x + d - 2, 226, MARINA.x + d + 2, MARINA.to)
  area(INK.house, SHIP.x - 13, SHIP.z - 80, SHIP.x + 13, SHIP.z + 80, 12)

  for (const r of [...ribbons].reverse()) line("#14181c", r.half * 2 + 3, r.points)
  for (const r of [...ribbons].reverse()) line(r.name === "hill" ? INK.hill : INK.ring, Math.max(9, r.half * 1.5), r.points)
  g.fillStyle = INK.hill
  g.beginPath()
  g.arc(LOOKOUT.x, LOOKOUT.z, LOOKOUT.r, 0, 7)
  g.fill()
  return canvas
}

const closest = (lines, v) => lines.reduce((best, w, i) => (Math.abs(w - v) < Math.abs(lines[best] - v) ? i : best), 0)
/** The way to a kerbside spot along the streets: a list of [x, z] with at most three corners. */
export function route(from, goal) {
  const along = goal.side === "n" || goal.side === "s", i = closest(AVENUES, from.x), j = closest(STREETS, from.z), x = AVENUES[i], z = STREETS[j]
  const gx = AVENUES[closest(AVENUES, goal.x)], gz = STREETS[closest(STREETS, goal.z)], out = [[from.x, from.z]]
  const onAvenue = Math.abs(from.x - x) <= aveHalf(i) + 2, onStreet = Math.abs(from.z - z) <= strHalf(j) + 2
  // On the right road already: follow it. On an avenue the way starts north or south, on a street east or west.
  if (along && onStreet && z === gz) out.push([from.x, z])
  else if (!along && onAvenue && x === gx) out.push([x, from.z])
  else if (onAvenue || !onStreet) out.push([x, from.z], [x, along ? gz : STREETS[closest(STREETS, (from.z + goal.z) / 2)]])
  else out.push([from.x, z], [along ? AVENUES[closest(AVENUES, (from.x + goal.x) / 2)] : gx, z])
  const [lx, lz] = out.at(-1)
  if (along) out.push([lx, gz], [goal.x, gz])
  else out.push([gx, lz], [gx, goal.z])
  out.push([goal.x, goal.z])
  return out.filter(([a, b], k) => !k || Math.hypot(a - out[k - 1][0], b - out[k - 1][1]) > 0.5)
}
/** Metres along a way. */
export const length = (points) => points.reduce((sum, [x, z], k) => (k ? sum + Math.hypot(x - points[k - 1][0], z - points[k - 1][1]) : 0), 0)
