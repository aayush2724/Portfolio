import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, Vector3 } from "three"
import { depthMaterial } from "../gfx/shadows"
import { material } from "../gfx/shared"
import { ball, box, curve, limb, mesh, mix, smax, smin, smooth } from "../gfx/solid"

// People, 1.78 m tall and facing +z. Head, hands, hair and every garment are shapes of their own, so hems, cuffs and
// collars have real edges. Each point knows its zone (which colour it takes) and how much it follows each joint, so
// the graphics chip can make a whole street of people walk.

const HIP = 0.93, KNEE = 0.5, SHOULDER = [0.178, 1.388], ELBOW = [0.243, 1.11], WRIST = [0.262, 0.872]
/** Zones, which the shader below colours: `INKED` is glass and hard plastic, `MATCHING` an accessory in the top's colour. */
const SKIN = 0, HAIR = 1, TOP = 2, LOWER = 3, SHOE = 4, TRIM = 5, MATCHING = 6, INKED = 7

/** A body with oval slices: half width, half depth and how far forward each slice sits, by height. */
const loft = (w, d, f) => {
  const W = curve(w, 0.012), D = curve(d, 0.012), F = curve(f, 0.02)
  return (x, y, z) => {
    const a = W(y), b = D(y)
    return (Math.pow(Math.pow(Math.abs(x) / a, 2.4) + Math.pow(Math.abs(z - F(y)) / b, 2.4), 1 / 2.4) - 1) * Math.min(a, b) * 0.85
  }
}
const coat = loft(
  [[0.86, 0.168], [0.9, 0.174], [0.95, 0.176], [1.05, 0.167], [1.14, 0.166], [1.24, 0.177], [1.32, 0.184], [1.375, 0.177], [1.41, 0.16], [1.44, 0.128], [1.468, 0.092], [1.51, 0.07]],
  [[0.86, 0.12], [0.9, 0.126], [0.95, 0.128], [1.05, 0.117], [1.14, 0.115], [1.24, 0.124], [1.31, 0.128], [1.375, 0.115], [1.425, 0.096], [1.47, 0.078], [1.51, 0.069]],
  [[0.86, -0.014], [0.95, -0.012], [1.08, 0], [1.24, 0.005], [1.32, 0.002], [1.42, -0.016], [1.51, -0.02]],
)
/** How much narrower a slighter build is at each height. */
const slimmer = curve([[0.8, 0.99], [0.95, 0.96], [1.1, 0.84], [1.25, 0.87], [1.38, 0.86], [1.48, 0.92]], 0.03), INWARD = 0.023

const armLine = (x, y, z, a, b, c) => smin(limb(x, y, z, SHOULDER[0], SHOULDER[1], -0.014, ELBOW[0], ELBOW[1], -0.02, a, b), limb(x, y, z, ELBOW[0], ELBOW[1], -0.02, WRIST[0], WRIST[1], 0.02, b, c), 0.008)
const legLine = (x, y, z, a, b, c) => smin(limb(x, y, z, 0.084, 0.9, -0.004, 0.099, KNEE, 0.012, a, b), limb(x, y, z, 0.099, KNEE, 0.012, 0.104, 0.05, -0.014, b, c), 0.012)

const head = (slim) => (x, y, z) => {
  const s = slim ? x * (1 + 0.09 * smooth(1.66, 1.56, y)) : x
  let d = smin(ball(s, y - 1.678, z + 0.012, 0.077, 0.097, 0.1), ball(s, y - 1.608, z - 0.02, 0.059, 0.076, 0.07), 0.045)
  d = smin(d, ball(s, y - 1.553, z - 0.072, slim ? 0.017 : 0.025, 0.016, 0.018), 0.03) // chin
  d = smin(d, ball(s - 0.047, y - 1.63, z - 0.058, 0.023, 0.019, 0.027), 0.03) // cheekbone
  d = smin(d, ball(s - 0.034, y - 1.597, z - 0.05, 0.026, 0.03, 0.03), 0.035) // cheek
  d = smin(d, limb(s, y, z, 0, 1.674, 0.087, 0.048, 1.675, 0.065, slim ? 0.009 : 0.0115, 0.008), 0.022) // brow
  d = smax(d, -ball(s - 0.032, y - 1.648, z - 0.106, 0.021, 0.0135, 0.021), 0.014)
  d = smin(d, ball(s - 0.0315, y - 1.6475, z - 0.0765, 0.0148, 0.0125, 0.0135), 0.004) // eye
  d = smin(d, limb(s, y, z, 0, 1.664, 0.089, 0, 1.622, 0.112, 0.008, slim ? 0.0108 : 0.0125), 0.012) // nose
  d = smin(d, ball(s - 0.0122, y - 1.617, z - 0.1, 0.0082, 0.0072, 0.0115), 0.008)
  d = smin(d, limb(s, y, z, 0, 1.5868, 0.0945, 0.021, 1.583, 0.081, 0.0072, 0.0035), 0.008) // lips
  d = smin(d, limb(s, y, z, 0, 1.5742, 0.093, 0.018, 1.578, 0.081, 0.0085, 0.004), 0.008)
  d = smin(d, smax(ball(x - 0.081, y - 1.64, z + 0.012, 0.012, 0.032, 0.021), -ball(x - 0.094, y - 1.643, z + 0.006, 0.009, 0.019, 0.011), 0.005), 0.007) // ear
  d = smin(d, limb(x, y, z, 0, 1.44, -0.026, 0, 1.585, -0.006, slim ? 0.053 : 0.061, slim ? 0.045 : 0.053), 0.025)
  // What an open neckline shows of the chest.
  return smin(d, smax(coat(x / (slim ? slimmer(y) : 1), y, z) + 0.014, Math.max(1.35 - y, y - 1.5), 0.01), 0.02)
}
const hand = (x, y, z) => {
  let d = ball(x - 0.268, y - 0.806, z - 0.036, 0.0175, 0.05, 0.041)
  for (let k = 0; k < 4; k++) {
    const f = z - 0.036 - (k - 1.5) * 0.019, long = [0.066, 0.082, 0.078, 0.058][k]
    d = smin(d, smin(limb(x, y, f, 0.268, 0.785, 0, 0.266, 0.772 - long * 0.5, 0.003, 0.0098, 0.0086), limb(x, y, f, 0.266, 0.772 - long * 0.5, 0.003, 0.254, 0.772 - long, 0.003, 0.0086, 0.0072), 0.004), 0.006)
  }
  return smin(d, smin(limb(x, y, z, 0.265, 0.835, 0.06, 0.256, 0.795, 0.09, 0.0125, 0.0105), limb(x, y, z, 0.256, 0.795, 0.09, 0.249, 0.762, 0.096, 0.0105, 0.008), 0.005), 0.016)
}

/** Where a neckline runs: higher at the back and over the shoulders. */
const neckline = (x, z) => 1.452 - 0.42 * z + 2.6 * x * x
const top = ({ slim, sleeve, hem, neck }) => (x, y, z) => {
  const a = x + (slim ? INWARD : 0), edge = neckline(x, z)
  let d = coat(x / (slim ? slimmer(y) : 1), y, z) - (sleeve ? 0.004 * smooth(1.3, 1, y) : 0)
  if (slim) d = smin(d, ball(x - 0.064, y - 1.265, z - 0.082, 0.054, 0.052, 0.048), 0.05)
  // Cloth gathers above the band. The stump of a sleeve rounds the shoulder off; the sleeve itself turns inside it.
  if (hem < 0.95 && !sleeve) d += 0.007 * smooth(hem + 0.05, hem + 0.036, y) - 0.005 * Math.exp(-(((y - hem - 0.085) / 0.035) ** 2))
  d = smin(d, limb(a, y, z, SHOULDER[0], SHOULDER[1], -0.014, 0.2, 1.294, -0.016, 0.068, sleeve ? 0.064 : 0.058), 0.05)
  d = smax(smax(d, hem - y, 0.006), y - edge - 0.004, 0.004)
  return smax(d, -Math.max(Math.hypot(x * 0.92, z + (neck === "rib" ? 0 : 0.012)) - (neck === "rib" ? 0.077 : 0.062), edge - 0.045 - y), 0.004)
}
/** A sleeve down to a cuff, or cut off at the height `end`. */
const sleeve = (end) => (x, y, z) => {
  if (end) return smax(armLine(x, y, z, 0.067, 0.071, 0.045), end - y, 0.006)
  const cuff = 0.008 * smooth(0.932, 0.92, y) - 0.006 * Math.exp(-(((y - 0.965) / 0.03) ** 2)), crease = 0.0028 * Math.sin(y * 128 + z * 46 + x * 20) * Math.exp(-(((y - 1.12) / 0.06) ** 2)) + 0.0026 * Math.sin(y * 150 - z * 30) * Math.exp(-(((y - 0.965) / 0.035) ** 2))
  return smax(armLine(x, y, z, 0.065, 0.056, 0.045) + cuff + crease, 0.883 - y, 0.006)
}
const legs = ({ slim, short }) => (x, y, z) => {
  const crease = 0.0022 * Math.sin(y * 105 + z * 60 + x * 25) * Math.exp(-(((y - 0.5) / 0.07) ** 2)) + (short ? 0 : 0.0034 * Math.sin(y * 118 - z * 36 + x * 30) * Math.exp(-(((y - 0.13) / 0.07) ** 2)))
  const limbs = legLine(x, y, z, slim ? 0.078 : 0.084, short ? 0.09 : slim ? 0.064 : 0.074, slim ? 0.057 : 0.067) + crease
  const seat = smax(coat(x / (slim ? slimmer(y) : 1), y, z) + 0.009, Math.max(y - 1.0, 0.85 - y), 0.02)
  return smax(smin(limbs, seat, 0.035), (short ? 0.56 : 0.046) - y, 0.005)
}
const calf = (x, y, z) => smin(limb(x, y, z, 0.099, 0.62, 0.008, 0.099, KNEE, 0.014, 0.066, 0.05), smin(limb(x, y, z, 0.099, KNEE, 0.014, 0.103, 0.09, -0.016, 0.05, 0.034), ball(x - 0.1, y - 0.36, z + 0.024, 0.043, 0.1, 0.042), 0.04), 0.03)
const shoe = (() => {
  const wide = curve([[-0.112, 0.012], [-0.1, 0.03], [-0.04, 0.036], [0.05, 0.045], [0.1, 0.047], [0.14, 0.036], [0.168, 0.012]], 0.012), high = curve([[-0.112, 0.07], [-0.08, 0.108], [-0.02, 0.112], [0.03, 0.09], [0.08, 0.062], [0.13, 0.046], [0.168, 0.03]], 0.02)
  return (x, y, z) => {
    const w = wide(z), h = high(z), upper = (Math.pow(Math.pow(Math.abs(x - 0.104) / w, 2.6) + Math.pow(Math.max(0, y) / h, 2.6), 1 / 2.6) - 1) * Math.min(w, h) * 0.8
    const sole = Math.max(Math.abs(x - 0.104) - w - 0.004, y - 0.026)
    return smax(Math.max(smin(upper, smax(sole, -y, 0.004), 0.003), Math.abs(z - 0.028) - 0.142), -y, 0.004)
  }
})()

/** How low hair grows, by the angle round the head: 0 is the forehead, pi the back of the neck. */
const hairline = curve([[0, 1.724], [0.55, 1.718], [0.95, 1.694], [1.25, 1.648], [1.42, 1.636], [1.6, 1.668], [1.9, 1.655], [2.2, 1.606], [2.6, 1.578], [3.15, 1.57]], 0.08)
const around = (x, z) => Math.atan2(Math.abs(x), z + 0.004)
const scalp = (x, y, z, more = 0) => ball(x, y - 1.69, z + 0.014, 0.083 + more, 0.099 + more, 0.107 + more)
const strands = (x, y, z, k) => k * Math.sin(Math.atan2(x, z + 0.02) * 19 + y * 34) * Math.cos(Math.atan2(x, z + 0.02) * 7 - y * 52)
const cropped = (x, y, z) => smax(smin(scalp(x, y, z), ball(x, y - 1.752, z - 0.008, 0.064, 0.036, 0.086), 0.03) + strands(x, y, z, 0.0032), hairline(around(x, z)) - y, 0.006)
const HAIRS = {
  short: cropped,
  // Combed over to one side.
  swept: (x, y, z) => smax(smin(smin(scalp(x, y, z), ball(x - 0.012, y - 1.758, z - 0.022, 0.07, 0.034, 0.078), 0.03), limb(x, y, z, 0.05, 1.768, 0.03, -0.045, 1.738, 0.078, 0.02, 0.014), 0.02) + strands(x, y + x * 0.5, z, 0.0036), hairline(around(x, z)) - y - (z > 0.02 ? 0.012 : 0) * smooth(0.02, -0.05, x), 0.006),
  bob: (x, y, z) => {
    const hang = smax((Math.hypot(x / 0.094, (z + 0.022) / 0.1) - 1) * 0.09 + 0.012 * smooth(1.58, 1.53, y), y - 1.7, 0.02)
    let d = smin(scalp(x, y, z, 0.01), hang, 0.03) + strands(x, y * 0.4, z, 0.0028)
    d = smax(d, -ball(x, y - 1.622, z - 0.12, 0.069, 0.092, 0.098), 0.012)
    return smax(d, 1.53 + 0.12 * Math.max(0, -z) - y, 0.006)
  },
  ponytail: (x, y, z) => smin(smax(scalp(x, y, z, -0.002) + strands(x, y, z, 0.0018), hairline(around(x, z)) - y, 0.006), smin(limb(x, y, z, 0, 1.728, -0.122, 0, 1.69, -0.176, 0.02, 0.03), smin(limb(x, y, z, 0, 1.69, -0.176, 0, 1.56, -0.186, 0.03, 0.032), limb(x, y, z, 0, 1.56, -0.186, 0, 1.41, -0.158, 0.032, 0.008), 0.02), 0.02), 0.008),
  braids: (x, y, z) => {
    const line = [[0.076, 1.625, -0.02], [0.086, 1.53, 0.012], [0.092, 1.45, 0.066], [0.094, 1.375, 0.118], [0.092, 1.28, 0.138]]
    let d = smax(scalp(x, y, z, -0.001) + strands(x, y, z, 0.0018) + 0.004 * Math.exp(-((x / 0.004) ** 2)), hairline(around(x, z)) - y, 0.006)
    for (let i = 0; i < 4; i++) d = smin(d, limb(x, y, z, ...line[i], ...line[i + 1], 0.017 - i * 0.0014, 0.0156 - i * 0.0014) - 0.0045 * Math.abs(Math.sin(y * 105)), 0.006)
    return d
  },
}
const peak = (x, y, z) => {
  const reach = (Math.hypot(x / 0.079, (z - 0.078) / 0.104) - 1) * 0.075, sheet = Math.abs(y - (1.713 - 0.3 * Math.max(0, z - 0.08) - 2.6 * x * x)) - 0.0042
  return smax(smax(reach, sheet, 0.004), 0.06 - z, 0.004)
}
/** Hats and other things worn, each a list of zone, shape and the box it fits in. */
const ON_HEAD = [0, 1.62, -0.15, 0.13, 1.86, 0.22], WORN = {
  cap: [
    [MATCHING, (x, y, z) => smin(smax(ball(x, y - 1.7, z + 0.012, 0.0905, 0.092, 0.1125), 1.697 - 0.12 * z - y, 0.005), ball(x, y - 1.792, z + 0.012, 0.009, 0.005, 0.009), 0.004), ON_HEAD],
    [TRIM, peak, [0, 1.62, 0.04, 0.1, 1.75, 0.2], "thin"],
  ],
  beanie: [
    [MATCHING, (x, y, z) => smin(smax(ball(x, y - 1.703, z + 0.012, 0.092, 0.106, 0.112), 1.69 - 0.24 * z - y, 0.005), ball(x, y - 1.818, z + 0.014, 0.022, 0.021, 0.022), 0.006), ON_HEAD],
    [TRIM, (x, y, z) => smax(Math.abs((Math.hypot(x / 0.0945, (z + 0.012) / 0.1145) - 1) * 0.094) - 0.006, Math.abs(y - 1.707 + 0.24 * z) - 0.021, 0.008), ON_HEAD],
  ],
  headphones: [
    [MATCHING, (x, y, z) => smax(Math.abs(Math.hypot(x, (y - 1.672) * 0.86) - 0.106) - 0.0055, Math.max(Math.abs(z + 0.006) - 0.012, 1.66 - y), 0.004), ON_HEAD],
    [TRIM, (x, y, z) => box(x - 0.099, y - 1.64, z + 0.008, 0.017, 0.037, 0.031, 0.015), [0, 1.58, -0.06, 0.14, 1.7, 0.05]],
  ],
  shades: [[INKED, (x, y, z) => smin(smax(ball(x - 0.034, y - 1.647, z - 0.086, 0.033, 0.021, 0.02), 0.08 - z, 0.004), Math.min(limb(x, y, z, 0, 1.655, 0.103, 0.012, 1.655, 0.1, 0.003, 0.003), limb(x, y, z, 0.062, 1.654, 0.085, 0.086, 1.657, -0.01, 0.0035, 0.003)), 0.004), [0, 1.61, -0.03, 0.11, 1.69, 0.13]]],
  scarf: [[TRIM, (x, y, z) => smin(Math.hypot(Math.hypot(x, z + 0.012) - 0.078, y - 1.475 + 0.22 * (z + 0.012)) - 0.021 + 0.003 * Math.sin(Math.atan2(x, z) * 14 + y * 90), ball(x, y - 1.43, z - 0.088, 0.03, 0.036, 0.018), 0.015), [0, 1.37, -0.14, 0.14, 1.55, 0.14]]],
  collar: [[TOP, (x, y, z) => smax(smax(Math.abs(Math.hypot(x, z + 0.016) - 0.073) - 0.0058, Math.max(y - 1.53 + 0.34 * Math.max(0, z + 0.016), 1.4 - y), 0.004), z > 0 ? (y - 1.418) * 0.42 - x : -1, 0.004), [0, 1.39, -0.11, 0.1, 1.55, 0.08]]],
  hood: [[TOP, (x, y, z) => smax(smin(smin(ball(x, y - 1.448, z + 0.108, 0.11, 0.062, 0.05), ball(x, y - 1.475, z + 0.09, 0.088, 0.034, 0.03), 0.02), limb(x, y, z, 0.082, 1.478, -0.05, 0.03, 1.432, 0.086, 0.027, 0.016), 0.022), 0.0635 - Math.hypot(x, z + 0.012), 0.008), [0, 1.36, -0.19, 0.15, 1.54, 0.12]]],
  rib: [[TOP, (x, y, z) => Math.hypot(Math.hypot(x * 0.92, z) - 0.0785, y - neckline(x, z)) - 0.0068, [0, 1.38, -0.1, 0.11, 1.52, 0.1]]],
  belt: [[INKED, (x, y, z) => smax(Math.abs(coat(x, y, z) - 0.001) - 0.004, Math.abs(y - 0.985) - 0.017, 0.003), [0, 0.95, -0.17, 0.22, 1.02, 0.15]]],
  tie: [[TRIM, (x, y, z) => ball(x, y - 1.722, z + 0.13, 0.026, 0.024, 0.017), [0, 1.68, -0.17, 0.05, 1.77, -0.09]]],
  bands: [[TRIM, (x, y, z) => ball(x - 0.092, y - 1.287, z - 0.137, 0.02, 0.013, 0.02), [0, 1.24, 0.1, 0.13, 1.32, 0.18]]],
}

/** Outfits by cut: where the cloth ends and what the neck looks like, and the number the shader knows each by. */
const CUTS = { jacket: { style: 0, neck: "collar", hem: 0.905 }, suit: { style: 1, neck: "collar", hem: 0.965 }, hoodie: { style: 2, neck: "hood", hem: 0.895 }, tee: { style: 3, neck: "rib", sleeve: 1.2, hem: 0.875 } }

/** Size of the grid each part is measured on, in metres: for a street, for someone close by, and for the player. */
const FINE = { head: [0.036, 0.011, 0.0065], hand: [0.032, 0.011, 0.0058], hair: [0.036, 0.013, 0.0078], cloth: [0.062, 0.02, 0.013], limb: [0.03, 0.014, 0.0095], worn: [0.034, 0.011, 0.0065], thin: [0.03, 0.007, 0.0034] }
const kept = new Map()
/** One part of a figure as triangles. Bodies share theirs, so another haircut costs only the hair. */
function part(key, f, bounds, size, detail, mirror = true) {
  const id = `${key}/${detail}`
  if (!kept.has(id)) kept.set(id, mesh(f, bounds, FINE[size][detail], { mirror, slack: 2.2 }))
  return kept.get(id)
}

/** How far a point follows the hip, knee, shoulder and elbow. */
const still = () => [0, 0, 0, 0], leg = (y) => [smooth(1, 0.84, y), smooth(0.56, 0.44, y), 0, 0], arm = (y) => [0, 0, 1, smooth(ELBOW[1] + 0.05, ELBOW[1] - 0.05, y)]
function buildFigure({ hair = "short", hat, extra, cut = "jacket", shorts = false, slim = false, detail = 1 } = {}) {
  const c = { ...CUTS[cut], slim }, bare = c.sleeve > 1, build = slim ? "slim" : "broad", list = []
  const add = (zone, m, bones = still) => list.push({ zone, m, bones }), shift = (f) => (slim ? (x, y, z) => f(x + INWARD, y, z) : f)
  add(SKIN, part(`head ${build}`, head(slim), [0, 1.33, -0.14, 0.2, 1.8, 0.14], "head", detail))
  add(SKIN, part(`hand ${build}`, shift(hand), [0, 0.66, -0.04, 0.32, 0.9, 0.13], "hand", detail), arm)
  add(SKIN, part(`arm ${build}${bare}`, shift((x, y, z) => smax(armLine(x, y, z, 0.05, slim ? 0.036 : 0.042, slim ? 0.024 : 0.028), y - (bare ? 1.27 : 0.93), 0.004)), [0, 0.84, -0.08, 0.34, 1.3, 0.08], "limb", detail), arm)
  add(TOP, part(`${cut} ${build}`, top(c), [0, 0.8, -0.2, 0.3, 1.54, 0.2], "cloth", detail), leg)
  add(TOP, part(`sleeve ${build}${bare}`, shift(sleeve(c.sleeve)), [0, 0.86, -0.12, 0.36, 1.48, 0.1], "cloth", detail), arm)
  add(LOWER, part(`legs ${build}${shorts}`, legs({ slim, short: shorts }), [0, 0.02, -0.2, 0.26, 1.03, 0.2], "cloth", detail), leg)
  if (shorts) add(SKIN, part("calf", calf, [0, 0.05, -0.1, 0.2, 0.62, 0.1], "limb", detail), leg)
  add(SHOE, part("shoe", shoe, [0, -0.02, -0.13, 0.18, 0.13, 0.19], "limb", detail), leg)
  // Under a hat only the sides and the back show.
  add(HAIR, hat ? part("under", (x, y, z) => smax(cropped(x, y, z), y - 1.71, 0.004), [0, 1.54, -0.14, 0.11, 1.74, 0.12], "hair", detail) : part(hair, HAIRS[hair], [hair === "swept" ? -0.13 : 0, 1.24, -0.24, 0.13, 1.84, 0.17], "hair", detail, hair !== "swept"))
  for (const name of [c.neck, hat, extra, cut === "suit" && "belt", hair === "ponytail" && "tie", hair === "braids" && "bands"]) if (name) WORN[name].forEach(([zone, f, bounds, size = "worn"], i) => add(zone, part(`${name} ${i}`, f, bounds, size, detail)))

  const n = list.reduce((sum, { m }) => sum + m.pos.length / 3, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), zone = new Float32Array(n), bones = new Float32Array(n * 4), index = []
  let at = 0
  for (const { zone: z, m, bones: follow } of list) {
    pos.set(m.pos, at * 3)
    nor.set(m.nor, at * 3)
    for (const i of m.index) index.push(i + at)
    for (let i = 0; i < m.pos.length / 3; i++) {
      zone[at + i] = z
      bones.set(follow(m.pos[i * 3 + 1]), (at + i) * 4)
    }
    at += m.pos.length / 3
  }
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(pos, 3))
  g.setAttribute("normal", new BufferAttribute(nor, 3))
  g.setAttribute("zone", new BufferAttribute(zone, 1))
  g.setAttribute("bones", new BufferAttribute(bones, 4))
  g.setIndex(index)
  return g
}

/** Moves p and n with the joints. aMove: stride phase, swing 0..1, pose (0 walk, 1 sit, 2 wave), clock offset. */
const POSE = /* glsl */ `
vec2 turn2(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s,v.x*s+v.y*c); }
void hinge(inout vec3 p,inout vec3 n,vec2 at,float a){ p.yz=turn2(p.yz-at,a)+at; n.yz=turn2(n.yz,a); }
void pose(inout vec3 p,inout vec3 n,vec4 bones,vec4 mv){
  float side=p.x<0.?-1.:1.,ph=mv.x+(side>0.?0.:PI),k=mv.y,run=smoothstep(.62,1.,k),sit=step(.5,mv.z)*step(mv.z,1.5),wave=step(1.5,mv.z)*step(side,0.);
  float hip=sin(ph)*mix(.0,.62,k)+run*.1,knee=max(0.,sin(ph-1.9)*.9+.12)*mix(0.,1.05,k)+run*.25;
  float arm=-sin(ph)*mix(.03,.62,k),elbow=mix(.14,.45,k)+run*.72+max(0.,-sin(ph))*.3*k;
  hip=mix(hip,1.42,sit); knee=mix(knee,1.35,sit); arm=mix(arm,.72,sit); elbow=mix(elbow,.6,sit);
  arm*=1.-wave; elbow*=1.-wave;
  hinge(p,n,vec2(${KNEE},.012),knee*bones.y);
  hinge(p,n,vec2(${HIP},0.),-hip*bones.x);
  hinge(p,n,vec2(${ELBOW[1]},-.02),-elbow*bones.w);
  hinge(p,n,vec2(${SHOULDER[1]},-.014),-arm*bones.z);
  if(wave>0.&&bones.z>0.){ float t=uTime*7.+mv.w,fore=(.35+.42*sin(t))*bones.w,up=2.45*bones.z; vec2 e=vec2(-${ELBOW[0]},${ELBOW[1]}),s=vec2(-${SHOULDER[0]},${SHOULDER[1]});
    p.xy=turn2(p.xy-e,-fore)+e; n.xy=turn2(n.xy,-fore); p.xy=turn2(p.xy-s,-up)+s; n.xy=turn2(n.xy,-up); }
  p.z+=run*.16*smoothstep(.9,1.6,p.y); p.y+=abs(cos(mv.x))*.035*k-.012*k; p.y-=sit*.5;
  p.y+=sin(uTime*1.7+mv.w)*.0025*smoothstep(1.,1.4,p.y);
}`
const COLOURS = ["aSkin", "aHair", "aTop", "aLegs", "aTrim"]
const HEAD = `attribute float zone; attribute vec4 bones,aMove; attribute vec3 ${COLOURS.join(",")};\n${POSE}`

const FACE = /* glsl */ `
// Tilts a normal as if the surface were raised by h metres.
vec3 dent(vec3 N,vec3 P,float h){ vec3 a=dFdx(P),b=dFdy(P),r=cross(b,N),t=cross(N,a); float det=dot(a,r); return normalize(abs(det)*N-sign(det)*(dFdx(h)*r+dFdy(h)*t)); }
float stripe(float x,float w){ return smoothstep(w,w*.6,abs(x)); }
// Skin with a face painted on it, in the figure's own coordinates.
vec3 face(vec3 c,vec3 hair,vec3 q,float specs,inout float rough){
  float ax=abs(q.x); vec2 e=vec2(ax-.0315,q.y-1.6475); float lid=.0068*sqrt(max(0.,1.-e.x*e.x/.00021)),open=smoothstep(.0009,-.0009,abs(e.y)-lid)*step(abs(e.x),.0145),r=length(e-vec2(-.0006,.0006));
  c*=mix(vec3(1.),vec3(1.06,.86,.84),smoothstep(.03,.008,length(vec2(ax-.047,(q.y-1.618)*1.2)))*.75+smoothstep(.02,.006,length(vec2(q.x,q.y-1.62)))*.6);
  c*=mix(1.,.84,smoothstep(.014,.0,abs(e.y-.001)-lid)*smoothstep(.02,.012,abs(e.x))*(1.-open));
  c=mix(c,vec3(.46,.43,.41),open); c=mix(c,mix(vec3(.06,.028,.014),vec3(.004),smoothstep(.0034,.0026,r)),open*smoothstep(.0066,.0056,r)); c=mix(c,vec3(.9),open*smoothstep(.0015,.0009,length(e-vec2(.0014,.0024))));
  c=mix(c,hair*.25,stripe(e.y-lid-.0004,.0015)*step(abs(e.x),.0145));
  float b=e.y-.0225-.004*(1.-pow(abs(e.x/.018-.2),2.)); c=mix(c,hair*.55,smoothstep(.0036,.0018,abs(b)*(1.+max(0.,e.x)*30.))*smoothstep(.0215,.017,abs(e.x-.001))*.85);
  float m=q.y-1.5806; c=mix(c,c*vec3(.82,.5,.5),smoothstep(.0002,-.0002,abs(m-.0002)-.0085*(1.-pow(ax/.0245,2.)))*step(ax,.0245)); c=mix(c,c*.28,stripe(m-ax*ax*2.6,.0014)*step(ax,.0225));
  c*=mix(1.,.45,smoothstep(.0045,.002,length(vec2(ax-.0068,(q.y-1.6125)*1.6))));
  rough=mix(rough,.1,open);
  if(specs>.5){ vec2 g=abs(vec2(ax-.0345,q.y-1.6455))-vec2(.0165,.0095); float o=length(max(g,0.))+min(max(g.x,g.y),0.)-.0095; c=mix(c,vec3(.01),max(stripe(o,.0024),stripe(q.y-1.652,.002)*step(ax,.011))); }
  return c;
}`
const COLOUR = /* glsl */ `
float z=vZone,ax=abs(vQ.x),h=0.,near=1.-smoothstep(7.,20.,distance(cameraPosition,P)),turn=atan(vQ.x,vQ.z+.01); vec3 q=vQ,c;
s.f0=vec3(.035); s.rough=.86;
if(z<.5){ c=vSkin; s.rough=.5; s.f0=vec3(.028); if(q.y<.175){ c=vec3(.66); s.rough=.9; h=.0006*sin(q.y*900.); } else { if(q.y>1.535&&q.z>.03) c=face(c,vHair,q,uSpecs,s.rough); else if(uSpecs>.5&&q.y>1.6) c=mix(c,vec3(.01),stripe(q.y-1.653,.002)); s.emit=c*vec3(1.,.3,.18)*.035*uBounce; } }
else if(z<1.5){ float a=vnoise(vec2(turn*17.+q.y*5.,q.y*16.)),b=vnoise(vec2(turn*70.+q.y*20.,q.y*36.)); c=vHair*(.5+.7*a+.4*b); h=.003*a+.0012*b; s.rough=.52; s.f0=vec3(.046); }
else if(z<2.5){ c=vTop; bool sleeve=vArm>.5; float front=step(0.,q.z),w=vnoise(vec2(q.y*27.+ax*20.,q.x*8.+q.z*10.))+.5*vnoise(vec2(q.y*58.-q.z*30.,q.x*21.+3.));
  h=w*(.0036+.0045*exp(-pow((q.y-1.1)/.09,2.))+.004*exp(-pow((q.y-.98)/.06,2.)));
  if(uStyle<2.5){ float rib=sleeve?smoothstep(.926,.922,q.y):uStyle!=1.?smoothstep(uHem+.046,uHem+.042,q.y):0.; c=mix(c,vTop*.5,rib*.9); h=mix(h,.0011*sin((sleeve?atan(ax-.252,q.z-.02)*30.:turn*95.)),rib); }
  if(uStyle<1.5){ float zip=stripe(q.x,.0042)*front; c=mix(c,vec3(.05),zip); s.rough=mix(s.rough,.35,zip); h-=.0008*stripe(ax-.01,.006)*front;
    if(uStyle>.5){ c=mix(c,vTrim,max(stripe(q.y-1.262,.017),sleeve?stripe(q.z+.012-(1.39-q.y)*.02,.011):0.)); c=mix(c,vec3(.75),stripe(abs(q.y-1.262)-.0215,.0022)); }
    else { vec2 k=vec2(ax-.115,q.y-1.05); float o=abs(k.x*.94+k.y*.34)-.0016; c*=1.-.6*smoothstep(.0014,-.0006,max(o,abs(k.y)-.062))*front; float yoke=stripe(q.y-1.355+front*ax*.12,.0018); c*=1.-.35*yoke; h-=.0014*yoke; c=mix(c,vTrim,stripe(q.y-1.305,.007)*front*step(.05,ax)*step(ax,.135)); } }
  else if(uStyle<2.5){ vec2 k=vec2(ax,q.y-1.03); float o=max(abs(k.y)-.075,k.x-.105+max(0.,k.y-.01)*.7); c*=1.-.4*stripe(o,.0022)*front; h+=.0035*smoothstep(.003,-.003,o)*front; c=mix(c,vTrim,stripe(ax-.03-(1.45-q.y)*.06,.0032)*front*step(1.335,q.y)*step(q.y,1.448)); }
  else { float o=length(vec2(q.x,q.y-1.27)); c=mix(c,vTrim,max(stripe(o-.048,.006),smoothstep(.026,.023,o))*uEmblem); h-=.0012*stripe(q.y-1.212,.002)*step(.17,ax); }
  c*=.93+.14*vnoise(q.xy*vec2(240.,210.)+q.z*200.)*near; h-=.0007*stripe(ax-.176+.02*(1.44-q.y),.005)*step(1.3,q.y); }
else if(z<3.5){ c=vLegs; float w=vnoise(vec2(q.y*24.-ax*16.,q.z*11.+q.x*9.))+.5*vnoise(vec2(q.y*52.+q.z*26.,q.x*24.)); h=w*(.003+.0055*exp(-pow((q.y-.5)/.1,2.))+.005*exp(-pow((q.y-.12)/.08,2.))+.004*exp(-pow((q.y-.86)/.05,2.)));
  float seam=stripe(q.z-.004,.0016)*step(.09,ax); c*=(1.-.3*seam)*(.92+.16*vnoise(q.xy*vec2(260.,190.)+q.z*230.)*near); h-=.0012*seam; if(uStyle>.5&&uStyle<1.5) c=mix(c,vTrim,stripe(q.z-.002,.011)*step(.1,ax)); }
else if(z<4.5){ float sole=step(q.y,.026); c=mix(vec3(.62,.61,.58),vTrim*.8+.04,stripe(q.z-.012-(q.y-.05)*.8,.013)*step(.02,abs(ax-.104))); c=mix(c,vec3(.72,.71,.68),sole); float lace=step(.03,q.z)*step(q.z,.095)*step(abs(ax-.104),.019)*step(.045,q.y); c=mix(c,vec3(.8),lace*step(.45,fract(q.z*78.))); c*=1.-.7*smoothstep(.0014,.0004,abs(q.y-.026)); s.rough=mix(.62,.8,sole); h=lace*.0016*sin(q.z*490.); }
else if(z<5.5){ c=vTrim; s.rough=.72; }
else if(z<6.5){ c=vTop; float seam=stripe(fract(turn/PI*3.)-.5,.02); c*=1.-.3*seam; h=-.001*seam; s.rough=.8; }
else { c=vec3(.011); s.rough=.16; s.f0=vec3(.05); }
s.alb=c; if(near>0.) s.N=dent(s.N,P,h*near);`

/** A crowd with a finely made figure for the people close by and a light one for everybody else. */
export default class Folk {
  constructor(engine, count, look, options) {
    this.close = new Crowd(engine, 14, look, options)
    this.far = new Crowd(engine, count, { ...look, detail: 0 }, options)
  }

  begin() {
    this.close.begin()
    this.far.begin()
  }

  put(person, distance) {
    const { close, far } = this
    ;(distance < 15 && close.mesh.count < close.most ? close : far).put(person)
  }

  end() {
    this.close.end()
    this.far.end()
  }
}

/** A crowd of one kind of figure, each with colours, stride and place of its own. */
export class Crowd {
  constructor(engine, count, look = {}, { cast = 1 } = {}) {
    const g = buildFigure(look), extra = (name, size) => g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage)), { style, hem } = CUTS[look.cut || "jacket"]
    extra("aMove", 4)
    for (const n of COLOURS) extra(n, 3)
    this.most = count
    this.mesh = new InstancedMesh(g, material({
      name: "figure", vary: "flat varying float vZone,vArm; varying vec3 vSkin,vHair,vTop,vLegs,vTrim,vQ;", vertHead: HEAD,
      vertex: "vZone=zone; vArm=bones.z; vSkin=aSkin; vHair=aHair; vTop=aTop; vLegs=aLegs; vTrim=aTrim; vQ=p; pose(p,n,bones,aMove);",
      head: `uniform float uStyle,uSpecs,uHem,uEmblem;\n${FACE}`, fragment: COLOUR,
      uniforms: { uStyle: { value: style }, uSpecs: { value: look.specs ? 1 : 0 }, uHem: { value: hem }, uEmblem: { value: look.emblem ? 1 : 0 } },
    }), count)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false
    this.mesh.layers.enable(1)
    this.mesh.count = 0
    engine.scene.add(this.mesh)
    this.twin = engine.shadows.cast(this.mesh, { material: depthMaterial({ vertHead: `#define PI 3.14159265359\n${HEAD}`, vertex: "pose(p,n,bones,aMove);" }), rings: cast })
  }

  begin() {
    this.mesh.count = 0
  }

  /** Adds one person: place, facing, stride in metres, pace in m/s and a `wear` of five colours. */
  put({ x, y, z, angle, stride = 0, speed = 0, wear, pose = 0, id = 0, size = 1, matrix }) {
    const i = this.mesh.count, { mesh } = this, a = mesh.geometry.attributes
    if (i >= this.most) return
    mesh.count++
    if (matrix) m.copy(matrix)
    else m.makeRotationFromEuler(e.set(0, angle + Math.PI, 0)).scale(v.setScalar(size)).setPosition(x, y, z)
    m.toArray(mesh.instanceMatrix.array, i * 16)
    const pace = Math.min(1, Math.abs(speed) / 4.6)
    a.aMove.array.set([((stride / mix(0.68, 1.15, pace)) * Math.PI) % (Math.PI * 2), Math.pow(pace, 0.6), pose, id * 1.7], i * 4)
    wear.forEach((c, k) => a[COLOURS[k]].array.set(c, i * 3))
  }

  end() {
    const { mesh } = this
    mesh.visible = mesh.count > 0
    if (!mesh.count) return
    for (const a of [mesh.instanceMatrix, ...["aMove", ...COLOURS].map((n) => mesh.geometry.attributes[n])]) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * a.itemSize); a.needsUpdate = true }
  }
}
const m = new Matrix4(), e = new Euler(), v = new Vector3(), tint = new Color()
/** Five colours as numbers the shader can use: skin, hair, top, trousers, trim. */
export const wear = (skin, ...rest) => [flesh(skin), ...rest].map((c) => tint.set(c).toArray())
/** A screen colour as dyed cloth, which gives back no more than `most` of the light. */
export const dyed = (c, most = 0.27) => {
  const dye = new Color(c)
  return dye.multiplyScalar(Math.min(1, most / Math.max(dye.r, dye.g, dye.b)))
}
/** Real skin is less colourful than one picked on a screen, and gives back about half the light at most. */
const flesh = (c) => {
  const skin = new Color(c)
  const grey = 0.2126 * skin.r + 0.7152 * skin.g + 0.0722 * skin.b
  return dyed(skin.lerp(new Color(grey, grey, grey), 0.4), 0.55)
}
export const SKINS = ["#c98e6a", "#8d5a3b", "#e0ac86", "#5b3826", "#b0714a", "#f0c8a4"]
export const LOCKS = ["#17110d", "#2b1b12", "#4d3220", "#0c0b0c", "#6e5a48", "#8a6a3c"]
export const TOPS = ["#e7e4dd", "#20262e", "#7d2a2a", "#2d4d6b", "#4f5f3e", "#c7a552", "#3a3a3f", "#a9b4bd", "#5a3b5e", "#c46a3c", "#17181b"]
export const LEGS = ["#1d2430", "#2f3440", "#15161a", "#4a4338", "#59616b", "#8b7f6a", "#24304a"]
/** The looks seen on the pavements, and how common each is. */
export const STREET = [
  { look: { hair: "short", cut: "jacket" }, share: 0.26 },
  { look: { hair: "short", cut: "tee" }, share: 0.2 },
  { look: { hair: "bob", cut: "tee", slim: true }, share: 0.18 },
  { look: { hair: "ponytail", cut: "hoodie", slim: true }, share: 0.18 },
  { look: { hat: "cap", cut: "tee", shorts: true }, share: 0.18 },
]
/** What each driver and the host at the stops wear. */
export const OUTFITS = {
  Rio: { hat: "cap", cut: "suit" },
  Nova: { hat: "beanie", cut: "jacket" },
  Zee: { cut: "hoodie", extra: "headphones" },
  Kai: { hat: "cap", cut: "tee", shorts: true, extra: "shades", emblem: true },
  Sky: { hat: "cap", cut: "jacket", extra: "scarf" },
  Mira: { hair: "ponytail", cut: "jacket", slim: true },
  Isha: { hair: "braids", cut: "suit", slim: true },
  Luna: { hair: "bob", cut: "hoodie", slim: true },
  Aayush: { hair: "swept", cut: "jacket", specs: true },
}
