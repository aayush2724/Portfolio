import Build from "../gfx/build"
import { clamp, mesh, mix, smax, smin, smooth } from "../gfx/solid"

// A wheel stands on the x axis with its outer face towards +x. Only the rim changes between designs.
const RIMS = {
  // Five double spokes that dive towards the hub.
  split: { n: 5, spoke: (r, t) => { const w = mix(0.017, 0.012, r), gap = mix(0.0, 0.052, smooth(0.25, 1, r)); return Math.abs(t - gap) - w }, dish: 0.055 },
  blade: { n: 7, spoke: (r, t) => Math.abs(t + 0.012 * r) - mix(0.022, 0.017, r), dish: 0.035 },
  mesh: { n: 10, spoke: (r, t) => Math.min(Math.abs(t - 0.036 * smooth(0.55, 1, r)) - 0.0095, Math.abs(t) - mix(0.016, 0.002, smooth(0.4, 0.75, r))), dish: 0.045 },
  star: { n: 5, spoke: (r, t) => t - mix(0.045, 0.026, smooth(0, 0.8, r)), dish: 0.03 },
  rugged: { n: 6, spoke: (r, t) => t - mix(0.03, 0.046, r), dish: 0.012 },
}

/** Rim, tyre, disc and caliper for one corner. `radius` and `width` are the tyre's, `rim` its metal part's radius. */
export function wheel({ design = "split", radius = 0.345, width = 0.265, rim = 0.255, tint = "#2b2d31", lip = "#8b8e93", detail = 1 } = {}) {
  const b = new Build(), half = width / 2
  const spin = (profile, sides) => {
    // The lathe turns around y, so the wheel is laid on its side afterwards.
    const start = b.pos.length
    b.lathe(profile, sides)
    for (let i = start; i < b.pos.length; i += 3) for (const a of [b.pos, b.nor]) [a[i], a[i + 1]] = [a[i + 1], -a[i]]
  }
  const sides = detail ? 56 : 20
  b.paint("#17181a", { rough: 0.86 })
  const bead = rim + 0.006
  // Recessed rain channels on the player's tyres. Traffic keeps a smooth tread.
  const tread = []
  if (detail) for (const offset of [-0.6, 0, 0.6]) {
    const x = offset * (half - 0.05)
    tread.push([radius, x - 0.007], [radius - 0.007, x - 0.004], [radius - 0.007, x + 0.004], [radius, x + 0.007])
  }
  spin([[bead, -half + 0.018], [rim + 0.022, -half + 0.004], [mix(rim, radius, 0.55), -half - 0.004], [radius - 0.022, -half + 0.008], [radius - 0.005, -half + 0.026], [radius, -half + 0.05], ...tread, [radius, half - 0.05], [radius - 0.005, half - 0.026], [radius - 0.022, half - 0.008], [mix(rim, radius, 0.55), half + 0.004], [rim + 0.022, half - 0.004], [bead, half - 0.018]], sides)
  b.paint(lip, { rough: 0.24, metal: 1 })
  spin([[bead, half - 0.018], [rim + 0.002, half - 0.006], [rim - 0.008, half - 0.007], [rim - 0.013, half - 0.018], [rim - 0.016, half - 0.05]], sides)
  b.paint("#1c1d20", { rough: 0.5, metal: 0.8 })
  spin([[rim - 0.016, half - 0.05], [rim - 0.034, half - 0.1], [rim - 0.034, -half + 0.02], [bead, -half + 0.018]], sides)
  if (detail) {
    const { n, spoke, dish } = RIMS[design], sector = Math.PI / n, hub = 0.062
    const f = (x, y, z) => {
      const r = Math.hypot(y, z), a = Math.atan2(y, z), k = Math.abs(((a % (2 * sector)) + 3 * sector) % (2 * sector) - sector), side = r * Math.sin(k), along = clamp((r - hub) / (rim - hub))
      const face = half - 0.016 - dish * (1 - along * along) // how deep the front of a spoke sits
      const arm = smax(smax(spoke(along, side), x - face + 0.25 * Math.max(0, side - 0.004), 0.006), face - mix(0.05, 0.034, along) - x, 0.004)
      const cap = smax(r - hub, Math.abs(x - (half - 0.045 - dish)) - 0.03, 0.012)
      let d = smin(arm, cap, 0.022)
      d = Math.max(d, r - rim + 0.012)
      const nut = Math.hypot(r * Math.cos(k) - 0.041, side) - 0.0075
      return Math.max(d, -Math.max(nut, half - 0.022 - dish - x))
    }
    b.paint(tint, { rough: 0.3, metal: 0.9 })
    b.add(mesh(f, [half - 0.13 - dish, -rim, -rim, half + 0.01, rim, rim], 0.0092, { sharp: 0.9, slack: 1.7 }))
    b.paint("#9a9ca0", { rough: 0.35, metal: 1 })
    const face = half - 0.015 - dish
    spin([[0.026, face], [0.023, face + 0.004], [0.019, face + 0.004]], 32)
    b.paint("#11151a", { rough: 0.22, metal: 0.7 })
    spin([[0.019, face + 0.004], [0.001, face + 0.005]], 32)
    b.paint("#9a9ca0", { rough: 0.35, metal: 1 })
    spin([[0.09, half - 0.115], [rim - 0.062, half - 0.115], [rim - 0.062, half - 0.145], [0.09, half - 0.145]], 40)
  } else {
    b.paint(tint, { rough: 0.35, metal: 0.8 })
    const { n } = RIMS[design]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 0.03
      b.quad([half - 0.05, w * c, w * s * -1], [half - 0.05, -w * c, w * s], [half - 0.02, rim * s - w * c, rim * c + w * s], [half - 0.02, rim * s + w * c, rim * c - w * s])
    }
    b.paint("#0c0c0d", { rough: 0.8 })
    spin([[0.001, half - 0.07], [rim, half - 0.07]].reverse(), 20)
  }
  return b.geometry()
}

/** The brake caliper, which stays still while the wheel turns. */
export function caliper(tint = "#b01c12", rim = 0.255, half = 0.13) {
  const b = new Build().paint(tint, { rough: 0.35 })
  b.add(mesh((x, y, z) => {
    const r = Math.hypot(y, z), a = Math.atan2(y, -z)
    return smax(smax(Math.abs(r - (rim - 0.075)) - 0.036, Math.abs(x - (half - 0.125)) - 0.036, 0.014), (Math.abs(a - 0.35) - 0.42) * r, 0.02)
  }, [half - 0.18, -0.1, -0.26, half - 0.07, 0.23, 0.02], 0.012))
  return b.geometry()
}
