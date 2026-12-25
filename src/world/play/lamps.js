import { light } from "../city/furnish"
import { things } from "../city/things"
import { G } from "../gfx/shared"

// The glow round every street lamp and traffic light near the camera.

const CELL = 60, REACH = 230
const cells = new Map()
const put = (item, x, y, z, more) => {
  const key = Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)
  if (!cells.has(key)) cells.set(key, [])
  cells.get(key).push({ item, x, y, z, ...more })
}
const WARM = [2.5, 1.45, 0.66], WHITE = [2, 1.86, 1.6], SOFT = [1.4, 0.9, 0.45]
for (const l of things.lamp) put(l, l.x + Math.sin(l.turn) * 2.38, (l.y ?? 0) + 8.85, l.z + Math.cos(l.turn) * 2.38, { tint: (Math.round(l.x / 120) + Math.round(l.z / 90)) % 3 ? WARM : WHITE, size: 1.15 })
for (const l of things.lampTwin) for (const s of [1, -1]) put(l, l.x + Math.sin(l.turn) * 2.38 * s, (l.y ?? 0) + 8.85, l.z + Math.cos(l.turn) * 2.38 * s, { tint: WARM, size: 1.15 })
for (const l of things.globe) put(l, l.x, (l.y ?? 0) + 3.62, l.z, { tint: SOFT, size: 0.8 })
/** Every lamp as [x, y, z, r, g, b], for the city lights seen from the hills and the bridge. */
export const beacons = [...cells.values()].flat().map((l) => [l.x, l.y, l.z, ...l.tint])
const HEADS = [[-3.6, 5.45, 0.24], [-7, 5.6, 0.24], [0, 2.7, 0.32]], COLOUR = { stop: [3.4, 0.16, 0.08], slow: [3, 1.5, 0.15], go: [0.12, 2.6, 1] }, DROP = { stop: 0.84, slow: 0.52, go: 0.2 }
for (const l of things.signal) {
  const k = l.scale ?? 1, s = Math.sin(l.turn) * k, c = Math.cos(l.turn) * k
  for (const [x, y, z] of HEADS) put(l, l.x + x * c + z * s, (l.y ?? 0) + y * k, l.z - x * s + z * c, { signal: true, nx: s, nz: c, size: 0.6 * k })
}

export function shine(camera, time, glow) {
  const { x, z } = camera.position, look = camera.matrixWorld.elements, night = G.uNight.value
  for (let i = Math.floor((x - REACH) / CELL); i <= Math.floor((x + REACH) / CELL); i++)
    for (let j = Math.floor((z - REACH) / CELL); j <= Math.floor((z + REACH) / CELL); j++)
      for (const l of cells.get(i * 4096 + j) || []) {
        if (l.item.out || (!l.signal && night < 0.08)) continue
        const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz)
        if (d > REACH || dx * look[8] + dz * look[10] > d * 0.35) continue
        const fade = Math.min(1, (REACH - d) / 60)
        if (!l.signal) glow(l.x, l.y, l.z, l.tint[0] * night * fade, l.tint[1] * night * fade, l.tint[2] * night * fade, l.size)
        else if (dx * l.nx + dz * l.nz < 0) {
          const state = light(l.item.i, l.item.j, l.item.ns, time), k = (0.35 + 0.65 * night) * fade, [r, g, b] = COLOUR[state]
          glow(l.x, l.y + DROP[state] * (l.item.scale ?? 1), l.z, r * k, g * k, b * k, l.size)
        }
      }
}
