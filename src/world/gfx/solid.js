import { BufferAttribute, BufferGeometry } from "three"

// Shapes are written as distance functions: negative inside, positive outside. `mesh` turns one into triangles.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x))
/** Joins two shapes with a fillet of about `k`. */
export const smin = (a, b, k) => {
  const h = k - Math.abs(a - b)
  return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - (h * h) / (4 * k)
}
/** Keeps what two shapes share and rounds the edge between them. */
export const smax = (a, b, k) => -smin(-a, -b, k)
export const box = (x, y, z, a, b, c, r = 0) => {
  x = Math.abs(x) - a + r
  y = Math.abs(y) - b + r
  z = Math.abs(z) - c + r
  const ox = x > 0 ? x : 0, oy = y > 0 ? y : 0, oz = z > 0 ? z : 0
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(x, y, z), 0) - r
}
/** A limb between two points whose thickness changes from `ra` to `rb`. */
export const limb = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(ra, rb, t)
}
export const ball = (x, y, z, a, b, c) => {
  const k = Math.hypot(x / a, y / b, z / c), g = Math.hypot(x / (a * a), y / (b * b), z / (c * c))
  return g > 1e-6 ? (k * (k - 1)) / g : -Math.min(a, b, c)
}

/**
 * A smooth line through [x, y] knots that never overshoots them. `soften` blurs it by that many units,
 * which removes the faint kinks shiny paint would otherwise show.
 */
export function curve(knots, soften = 0.04) {
  const n = knots.length, lo = knots[0][0], hi = knots[n - 1][0], N = 1024, step = (hi - lo) / N
  const slope = [], tangent = []
  for (let i = 0; i < n - 1; i++) slope.push((knots[i + 1][1] - knots[i][1]) / (knots[i + 1][0] - knots[i][0]))
  for (let i = 0; i < n; i++) {
    const a = slope[i - 1] ?? slope[i], b = slope[i] ?? slope[i - 1]
    tangent.push(i && i < n - 1 ? (a * b <= 0 ? 0 : (2 * a * b) / (a + b)) : a)
  }
  let table = new Float64Array(N + 1)
  for (let i = 0, k = 0; i <= N; i++) {
    const x = lo + i * step
    while (k < n - 2 && x > knots[k + 1][0]) k++
    const w = knots[k + 1][0] - knots[k][0], t = (x - knots[k][0]) / w, u = 1 - t
    table[i] = knots[k][1] * u * u * (1 + 2 * t) + knots[k + 1][1] * t * t * (3 - 2 * t) + w * t * u * (tangent[k] * u - tangent[k + 1] * t)
  }
  const r = Math.round(soften / step)
  for (let pass = 0; pass < 3 && r > 0; pass++) {
    const out = new Float64Array(N + 1)
    const at = (i) => (i < 0 ? 2 * table[0] - table[-i] : i > N ? 2 * table[N] - table[2 * N - i] : table[i])
    let sum = 0
    for (let i = -r; i <= r; i++) sum += at(i)
    for (let i = 0; i <= N; i++) {
      out[i] = sum / (2 * r + 1)
      sum += at(i + r + 1) - at(i - r)
    }
    table = out
  }
  return (x) => {
    const p = (x - lo) / step
    if (p <= 0) return table[0]
    if (p >= N) return table[N]
    const i = p | 0
    return table[i] + (table[i + 1] - table[i]) * (p - i)
  }
}

/**
 * Turns a distance function into triangles by dual contouring, which keeps sharp edges sharp.
 * `bounds` is [x0, y0, z0, x1, y1, z1]. With `mirror`, only x >= 0 is computed and the other side is copied.
 */
export function mesh(f, bounds, cell, { mirror = false, sharp = 0.88, slack = 1.5 } = {}) {
  let [x0, y0, z0, x1, y1, z1] = bounds
  if (mirror) x0 = -cell
  const nx = Math.ceil((x1 - x0) / cell), ny = Math.ceil((y1 - y0) / cell), nz = Math.ceil((z1 - z0) / cell)
  const X = nx + 1, Y = ny + 1, Z = nz + 1, XY = X * Y
  const F = mirror ? (x, y, z) => f(Math.abs(x), y, z) : f
  const value = new Float32Array(X * Y * Z)
  // Blocks far from the surface are filled with one number instead of being measured.
  const B = 4, reach = Math.sqrt(3) * B * 0.5 * cell * slack
  for (let k = 0; k < Z; k += B)
    for (let j = 0; j < Y; j += B)
      for (let i = 0; i < X; i += B) {
        const c = F(x0 + (i + B / 2) * cell, y0 + (j + B / 2) * cell, z0 + (k + B / 2) * cell), skip = Math.abs(c) > reach
        for (let c2 = k; c2 < Math.min(k + B, Z); c2++)
          for (let b = j; b < Math.min(j + B, Y); b++)
            for (let a = i; a < Math.min(i + B, X); a++) value[a + b * X + c2 * XY] = skip ? c : F(x0 + a * cell, y0 + b * cell, z0 + c2 * cell)
      }
  const e = Math.min(cell * 0.2, 0.004)
  const grad = (x, y, z, out, o) => {
    const a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e)
    const l = Math.hypot(a, b, c) || 1
    out[o] = a / l
    out[o + 1] = b / l
    out[o + 2] = c / l
  }
  // Every grid edge the surface crosses: where, and which way it faces there.
  const steps = [1, X, XY], edgeAt = [0, 1, 2].map(() => new Int32Array(value.length).fill(-1)), hit = [], tilt = [0, 0, 0]
  for (let k = 0; k < Z; k++)
    for (let j = 0; j < Y; j++)
      for (let i = 0; i < X; i++) {
        const at = i + j * X + k * XY, v = value[at]
        for (let d = 0; d < 3; d++) {
          if ((d === 0 ? i : d === 1 ? j : k) >= (d === 0 ? nx : d === 1 ? ny : nz)) continue
          const w = value[at + steps[d]]
          if (v < 0 === w < 0) continue
          let lo = 0, hi = 1, a = v, b = w, t = v / (v - w)
          const p = [x0 + i * cell, y0 + j * cell, z0 + k * cell], base = p[d]
          for (let s = 0; s < 3; s++) {
            p[d] = base + t * cell
            const m = F(p[0], p[1], p[2])
            if (Math.abs(m) < 1e-5) break
            if (m < 0 === a < 0) (lo = t), (a = m)
            else (hi = t), (b = m)
            t = lo + ((hi - lo) * a) / (a - b)
          }
          p[d] = base + t * cell
          grad(p[0], p[1], p[2], tilt, 0)
          edgeAt[d][at] = hit.length / 6
          hit.push(p[0], p[1], p[2], tilt[0], tilt[1], tilt[2])
        }
      }
  // One point per crossed cell, placed where the surfaces crossing it meet.
  const pos = [], nor = [], index = [], cells = new Map(), variants = []
  const edges = [[0, 0], [0, X], [0, XY], [0, X + XY], [1, 0], [1, 1], [1, XY], [1, 1 + XY], [2, 0], [2, 1], [2, X], [2, 1 + X]]
  const vertex = (at) => {
    let id = cells.get(at)
    if (id !== undefined) return id
    let n = 0, cx = 0, cy = 0, cz = 0
    const found = []
    for (const [d, o] of edges) {
      const h = edgeAt[d][at + o]
      if (h < 0) continue
      found.push(h * 6)
      cx += hit[h * 6]
      cy += hit[h * 6 + 1]
      cz += hit[h * 6 + 2]
      n++
    }
    cx /= n
    cy /= n
    cz /= n
    let xx = 0.08, yy = 0.08, zz = 0.08, xy = 0, xz = 0, yz = 0, bx = 0, by = 0, bz = 0
    for (const h of found) {
      const a = hit[h + 3], b = hit[h + 4], c = hit[h + 5], r = a * (hit[h] - cx) + b * (hit[h + 1] - cy) + c * (hit[h + 2] - cz)
      xx += a * a
      yy += b * b
      zz += c * c
      xy += a * b
      xz += a * c
      yz += b * c
      bx += a * r
      by += b * r
      bz += c * r
    }
    const A = yy * zz - yz * yz, Q = xz * yz - xy * zz, C = xy * yz - xz * yy, det = xx * A + xy * Q + xz * C
    let x = cx + (A * bx + Q * by + C * bz) / det
    let y = cy + (Q * bx + (xx * zz - xz * xz) * by + (xy * xz - xx * yz) * bz) / det
    let z = cz + (C * bx + (xy * xz - xx * yz) * by + (xx * yy - xy * xy) * bz) / det
    const i = at % X, j = ((at % XY) / X) | 0, k = (at / XY) | 0, m = cell * 0.05
    x = clamp(x, x0 + i * cell - m, x0 + (i + 1) * cell + m)
    y = clamp(y, y0 + j * cell - m, y0 + (j + 1) * cell + m)
    z = clamp(z, z0 + k * cell - m, z0 + (k + 1) * cell + m)
    id = pos.length / 3
    pos.push(x, y, z)
    grad(x, y, z, tilt, 0)
    nor.push(tilt[0], tilt[1], tilt[2])
    cells.set(at, id)
    return id
  }
  /** Where a face turns sharply away from its neighbours, that corner gets its own direction. */
  const corner = (at, h) => {
    const id = vertex(at), a = hit[h + 3], b = hit[h + 4], c = hit[h + 5]
    if (nor[id * 3] * a + nor[id * 3 + 1] * b + nor[id * 3 + 2] * c > sharp) return id
    const list = (variants[id] ||= [])
    for (const v of list) if (nor[v * 3] * a + nor[v * 3 + 1] * b + nor[v * 3 + 2] * c > 0.96) return v
    const v = pos.length / 3
    pos.push(pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2])
    nor.push(a, b, c)
    list.push(v)
    return v
  }
  const around = [[0, -X, -X - XY, -XY], [0, -XY, -1 - XY, -1], [0, -1, -1 - X, -X]]
  const centre = [] // faces on the mirror line must not be copied
  for (let k = 1; k < nz; k++)
    for (let j = 1; j < ny; j++)
      for (let i = 1; i < nx; i++) {
        const at = i + j * X + k * XY
        for (let d = 0; d < 3; d++) {
          const h = edgeAt[d][at] * 6
          if (h < 0) continue
          const [a, b, c, e2] = around[d].map((o) => corner(at + o, h))
          if (mirror && i === 1 && d !== 0) centre.push(index.length)
          // Split along the shorter diagonal, wound to face outwards.
          const far = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2
          const t = far(a, c) <= far(b, e2) ? [a, b, c, a, c, e2] : [b, c, e2, b, e2, a]
          if (value[at] >= 0) t.reverse()
          index.push(...t)
        }
      }
  if (mirror) {
    const n = pos.length / 3, m = index.length, skip = new Set(centre)
    for (let i = 0; i < n; i++) {
      pos.push(-pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
      nor.push(-nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2])
    }
    for (let i = 0; i < m; i += 6) if (!skip.has(i)) for (let t = i; t < i + 6; t += 3) index.push(index[t] + n, index[t + 2] + n, index[t + 1] + n)
  }
  return { pos, nor, index }
}

/** Packs meshed parts into one geometry. */
export function geometry({ pos, nor, index }) {
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute("normal", new BufferAttribute(new Int8Array(nor.map((v) => Math.round(v * 127))), 3, true))
  g.setIndex(new BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1))
  g.computeBoundingSphere()
  return g
}
