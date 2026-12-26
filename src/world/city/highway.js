import { BufferAttribute, BufferGeometry } from "three"
import Build from "../gfx/build"
import { material } from "../gfx/shared"
import { SURFACE } from "../gfx/surfaces"
import { ROAD } from "./ground"
import { across, land, pillars, ribbons } from "./land"

/** The driving surface of every road outside the grid. */
export function deckGeometry() {
  const pos = [], nor = [], lane = [], sort = [], index = []
  for (const r of ribbons) {
    let along = 0
    r.points.forEach((p, i) => {
      const [nx, nz] = across(r.points, i, r.closed), q = r.points[Math.max(0, i - 1)]
      along += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
      const b = r.points[Math.min(i + 1, r.points.length - 1)], run = Math.hypot(b[0] - q[0], b[2] - q[2]) || 1, slope = (b[1] - q[1]) / run
      for (const side of [-1, 1]) {
        pos.push(p[0] + nx * side * r.half, p[1] + (r.ramp ? 0.02 : 0.01), p[2] + nz * side * r.half)
        const l = Math.hypot(1, slope)
        nor.push(-slope * nz / l, 1 / l, (slope * nx) / l)
        lane.push(side * r.half, along)
        sort.push(r.half, r.lanes, r.median ? 1 : 0, r.name === "ring" ? 1 : 0)
      }
      if (i) { const k = pos.length / 3; index.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1) }
    })
  }
  const g = new BufferGeometry()
  for (const [name, data, n] of [["position", pos, 3], ["normal", nor, 3], ["lane", lane, 2], ["sort", sort, 4]]) g.setAttribute(name, new BufferAttribute(new Float32Array(data), n))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}

export const deckMaterial = (detail) =>
  material({
    name: "deck",
    defines: detail ? { ROAD_DETAIL: 1 } : {},
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    vary: "varying vec2 vLane; flat varying vec4 vSort;",
    vertHead: "attribute vec2 lane; attribute vec4 sort;",
    vertex: "vLane=lane; vSort=sort;",
    head: `${SURFACE}${ROAD}`,
    fragment: /* glsl */ `
vec2 p=P.xz; float px=max(fwidth(vLane.x),fwidth(vLane.y)),x=vLane.x,a=abs(x),half_=vSort.x,lanes=vSort.y,paint=0.,yellow=0.,lane=3.;
float first=vSort.z>.5?1.:0.,wide=lanes<.5?half_*2.:lanes>2.5?3.6:3.9; float dash=smoothstep(-.02,.02,abs(fract(vLane.y/12.)-.5)-.25);
if(lanes<.5){ paint=bandAA(a-half_+.95,.07,px); lane=x; }
else { lane=(fract((a-first)/wide)-.5)*wide; for(float k=1.;k<lanes;k++) paint=max(paint,bandAA(a-first-wide*k,.07,px)*dash); float edge=bandAA(a-first-wide*lanes,.075,px); paint=max(paint,edge);
  float mid=vSort.z>.5?bandAA(a-first+.12,.07,px):bandAA(a-.14,.055,px); if(mid>paint){ paint=mid; yellow=1.; } }
tarmac(s,p,px,lane,half_-a,paint,yellow);
if(vSort.w>.5){ float joint=bandAA((fract(vLane.y/40.)-.5)*40.,.09,px); s.alb=mix(s.alb,vec3(.02),joint); // expansion joints
  float t=(fract(vLane.y/40.)-.5)*40.,offset=a-5.;
  float pool=exp(-t*t/90.)*(.35+.65*exp(-offset*offset/40.));
  s.emit=s.alb*vec3(1.,.62,.32)*pool*uNight*1.05;
#ifdef ROAD_DETAIL
  if(uLite<.5 && px<.32){
    // Steel lips either side of the rubber expansion seal.
    float lip=bandAA(abs(t)-.115,.036,px);
    s.alb=mix(s.alb,vec3(.23,.22,.2),lip);
    s.metal=mix(s.metal,.8,lip);
    s.rough=mix(s.rough,.32,lip);
    // Reflectors sit in the gaps between dashes, with amber along the median.
    float acrossLane=a<2.?abs(a-.88):abs(abs(lane)-wide*.5);
    float stud=bandAA(acrossLane,.082,px)*bandAA(mod(vLane.y,12.)-6.,.065,px)
      *(1.-smoothstep(.09,.32,px));
    vec3 lens=a<2.?vec3(1.,.48,.055):vec3(.88,.93,1.);
    s.alb=mix(s.alb,lens*.65,stud);
    if(stud>0.) s.emit+=lens*stud*uNight*(.16+1.8*min(1.,lum(headlights(P,s.N))));
  }
#endif
}
soak(s,p,px,half_-a,0.);`,
  })

/** Walls, girders, pillars and the suspension bridge. Returns one mesh per stretch, so hidden ones are skipped. */
export function* structure(detail) {
  const wall = ["#b9b5ab", { rough: 0.9, surface: "concrete" }], girder = ["#8f8c84", { rough: 0.9, surface: "concrete" }]
  for (const r of ribbons) {
    if (!r.raised) continue
    let b = new Build()
    for (let i = 0; i < r.points.length - 1; i++) {
      const p = r.points[i], q = r.points[i + 1], [ax, az] = across(r.points, i, r.closed), [bx, bz] = across(r.points, i + 1, r.closed)
      const at = (k, o, y) => (k ? [q[0] + bx * o, q[1] + y, q[2] + bz * o] : [p[0] + ax * o, p[1] + y, p[2] + az * o])
      const strip = (o0, y0, o1, y1) => b.quad(at(0, o0, y0), at(1, o0, y0), at(1, o1, y1), at(0, o1, y1))
      const h = r.half, deep = Math.min(1.7, Math.max(0.05, p[1] - 0.05, 0))
      b.paint(...wall)
      ;[-1, 1].forEach((side, k) => {
        if (!r.walls[i][k]) return
        const o = side * h
        // A road barrier: sloped foot, flat top, a steel rail above it.
        if (side < 0) { strip(o + 0.42, 0.95, o + 0.55, 0).quad(at(0, o + 0.42, 0.95), at(0, o + 0.2, 0.95), at(1, o + 0.2, 0.95), at(1, o + 0.42, 0.95)); strip(o, -deep, o + 0.2, 0.95) }
        else { strip(o - 0.55, 0, o - 0.42, 0.95); strip(o - 0.42, 0.95, o - 0.2, 0.95); strip(o - 0.2, 0.95, o, -deep) }
      })
      if (r.median) {
        strip(-0.3, 0, -0.12, 0.9)
        strip(-0.12, 0.9, 0.12, 0.9)
        strip(0.12, 0.9, 0.3, 0)
      }
      b.paint(...girder)
      strip(h, -deep * 0.35, h * 0.62, -deep)
      strip(h * 0.62, -deep, -h * 0.62, -deep)
      strip(-h * 0.62, -deep, -h, -deep * 0.35)
      const c = pillars.find((q) => q.road === r && q.i === i)
      if (c) {
        const cap = p[1] - deep
        b.move(c.x, 0, c.z, c.turn).paint(...girder).box(0, cap - 1.3, 0, h * 1.5, 1.3, 1.9)
        for (const o of c.legs) b.box(o, Math.max(-13, land(c.x, c.z)) - 0.5, 0, 1.7, cap - 0.8 - Math.max(-13, land(c.x, c.z)), 1.7, "tb")
        b.move()
      }
      if (i % 14 === 13) {
        yield b.geometry()
        b = new Build()
      }
    }
    if (b.index.length) yield b.geometry()
  }
  yield* bridge(detail)
}

function* bridge(detail) {
  const { points } = ribbons[0], span = points.map((p, i) => ({ p, i })).filter(({ p }) => p[2] > 300 && Math.abs(p[0]) < 420), red = ["#8e2f22", { rough: 0.55, metal: 0.2 }], top = 112
  const tower = (x) => span.reduce((a, b) => (Math.abs(b.p[0] - x) < Math.abs(a.p[0] - x) ? b : a))
  const west = tower(-190), east = tower(190), O = 14.6
  for (const { p, i } of [west, east]) {
    const b = new Build().move(p[0], 0, p[2], -Math.atan2(across(points, i, true)[1], across(points, i, true)[0])).paint(...red)
    for (const s of [-1, 1]) {
      b.box(s * O, -14, 0, 4.4, p[1] + 12, 6.4, "b").box(s * O, p[1] - 2, 0, 3.6, top - p[1] - 26, 5.2).box(s * O, top - 28, 0, 3, 28, 4.4)
      b.paint("#6f6d68", { rough: 0.9, surface: "concrete" }).box(s * O, -14, 0, 9, 17, 12, "b").paint(...red)
    }
    for (const [y, h] of [[p[1] - 5.5, 3], [58, 4], [84, 4], [top - 5, 5]]) b.box(0, y, 0, O * 2 - 3, h, 3.4)
    for (const [lo, hi] of [[p[1] + 8, 58], [62, 84]]) for (const s of [-1, 1]) b.tube([-O * s + 1.6 * s, lo, 0], [O * s - 1.6 * s, hi, 0], 0.7, 0.7, 6, false)
    if (detail) {
      for (const side of [-1, 1]) {
        const x = side * O
        // Cable saddle and the flanges of the tower legs.
        b.paint("#56231f", { metal: 0.45 }).box(x, top, 0, 2.4, 0.55, 4.8)
        for (const face of [-1, 1]) for (const edge of [-1, 1]) {
          b.paint("#ac4130", { metal: 0.25 })
            .box(x + edge * 1.57, p[1] - 2, face * 2.6, 0.27, top - p[1] - 26, 0.24)
            .box(x + edge * 1.31, top - 28, face * 2.2, 0.24, 28, 0.2)
        }
      }
      for (const y of [62, 88]) {
        b.paint("#63251d").box(0, y, 0, 2 * O, 0.22, 5.9)
        for (const z of [-2.86, 2.86]) {
          b.box(0, y + 1.2, z, 2 * O, 0.09, 0.09)
          for (let x = -12; x <= 12; x += 3) b.box(x, y + 0.2, z, 0.09, 1, 0.09)
        }
      }
    }
    b.paint("#ff2a1a", { glow: 0.95 })
    for (const s of [-1, 1]) b.box(s * O, top, 0, 0.9, 0.9, 0.9)
    yield b.geometry()
  }
  // Main cables hang between the towers; thin ones drop from them to the road.
  const b = new Build().paint(...red)
  for (const s of [-1, 1]) {
    let last = null
    for (const { p, i } of span) {
      const [nx, nz] = across(points, i, true), x = p[0], w = west.p[0], e = east.p[0], mid = (w + e) / 2, half = (e - w) / 2
      const hang = x > w && x < e ? 35.5 + (top - 35.5) * ((x - mid) / half) ** 2 : null
      const approach = x <= w ? (w - x) / (w - span[0].p[0]) : (x - e) / (span.at(-1).p[0] - e)
      const y = hang ?? top - (top - p[1]) * Math.pow(approach, 0.82)
      const at = [x + nx * s * O, y, p[2] + nz * s * O]
      if (last) b.paint(...red).tube(last, at, 0.42, 0.42, 6, false)
      if (p === span[0].p || p === span.at(-1).p) {
        b.paint(...red).box(at[0], y - 1.6, at[2], 4.6, 3.2, 4.6)
      } else if (y - p[1] > 2) {
        // Anchor each hanger back into the deck edge.
        const foot = [at[0], p[1] - 0.45, at[2]]
        b.paint(...red).tube([x + nx * s * 12, p[1] - 0.45, p[2] + nz * s * 12], foot, 0.33, 0.33, 4)
        if (detail) {
          b.paint("#572826", { metal: 0.55 }).box(at[0], y - 0.57, at[2], 1.02, 1.08, 1.02)
          b.paint("#98382a").box(foot[0], foot[1] - 0.32, foot[2], 0.68, 0.88, 0.68)
        }
        b.paint("#7c4338", { rough: 0.6 }).tube(foot, at, 0.07, 0.07, 4, false)
      }
      b.paint("#ffe2b0", { glow: 0.36 }).box(at[0], y + 0.4, at[2], 0.3, 0.3, 0.3)
      last = at
    }
  }
  yield b.geometry()
}
