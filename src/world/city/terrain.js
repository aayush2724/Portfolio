import { BufferAttribute, BufferGeometry, Mesh, PlaneGeometry } from "three"
import Build from "../gfx/build"
import { material } from "../gfx/shared"
import { SURFACE } from "../gfx/surfaces"
import { MEADOW } from "./ground"
import { EDGE, dice } from "./plan"
import { APRON, SEA, SIGN_SPOT, eachRoad, land } from "./land"

/** Where the beach dips under the water. */
const WATERLINE = 232.5
const SWASH = /* glsl */ `
// Waves run up the sand and slide back. o is how many metres out to sea, negative on the sand.
// Gives the foam, and how much water covers the ground.
vec2 swash(vec2 p,float o){
  float t=uTime*.13+vnoise(vec2(p.x*.021,3.7))*2.2+vnoise(vec2(p.x*.09,8.1))*.35,n=floor(t),k=t-n;
  float run=k<.28?sin(k/.28*1.5708):.5+.5*cos((k-.28)/.72*3.1416);
  float in_=o+1.+vnoise(vec2(p.x*.4,n*3.1))*1.1+vnoise(vec2(p.x*1.7,n*5.3))*.35+run*(2.2+6.*vnoise(vec2(p.x*.05,n*7.3)));
  if(in_<=0.) return vec2(0.);
  float grain=vnoise(p*3.1+vec2(0.,uTime*.3))*.6+vnoise(p*9.)*.4;
  float rim=smoothstep(0.,.12,in_)*smoothstep(.9+.8*run,.1,in_)*smoothstep(.2,.5,grain+.25*(1.-k));
  float lace=smoothstep(.2,1.5,in_)*exp(-in_*.16)*smoothstep(.5,.72,vnoise(p*vec2(1.5,1.1)+vec2(n*5.,0.))*.65+grain*.4)*(1.-.75*k);
  return vec2(max(rim,lace*.8),smoothstep(0.,.25,in_));
}`

const lines = (from, to, step, grow = 1) => {
  const out = [from]
  let s = step
  while (Math.abs(to - out.at(-1)) > s * 1.2) { out.push(out.at(-1) + Math.sign(to - from) * s); s *= grow }
  out.push(to)
  return out
}

export function landGeometry() {
  const half = lines(0, 660, 11), wide = lines(660, 2300, 14, 1.13).slice(1)
  const xs = [...new Set([...[...half, ...wide].slice(1).map((x) => -x), ...half, ...wide, APRON.right, APRON.right + 3])].sort((a, b) => a - b)
  const zs = [...lines(-1000, -2700, 9, 1.13).reverse(), ...lines(-990, -632, 7.5), ...lines(-620, 196, 13), ...lines(EDGE.front, 300, 4.5), ...lines(312, 760, 30)]
  const nx = xs.length, pos = new Float32Array(nx * zs.length * 3), nor = new Int8Array(nx * zs.length * 3), index = []
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const k = (j * nx + i) * 3, y = land(x, z), e = 1.5, a = land(x - e, z) - land(x + e, z), b = land(x, z - e) - land(x, z + e), l = Math.hypot(a, 2 * e, b)
    pos.set([x, y, z], k)
    nor.set([(a / l) * 127, ((2 * e) / l) * 127, (b / l) * 127], k)
    if (!i || !j) return
    const inside = (u, v) => u > EDGE.left - 20 && u < EDGE.right + 20 && v > EDGE.back - 12 && v < EDGE.front - 1
    if (inside(xs[i - 1], zs[j - 1]) && inside(x, z)) return // hidden under the streets
    const c = j * nx + i
    index.push(c - nx - 1, c - 1, c, c - nx - 1, c, c - nx)
  }))
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(pos, 3))
  g.setAttribute("normal", new BufferAttribute(nor, 3, true))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}

export const landMaterial = () =>
  material({
    name: "land",
    head: `${SURFACE}${MEADOW}${SWASH}`,
    fragment: /* glsl */ `
vec3 N=s.N,T=vec3(1,0,0),B=vec3(0,0,1); vec2 p=P.xz; float px=length(fwidth(p)); float big=vnoise(p*.018)*.6+vnoise(p*.07+5.)*.4;
float beach=smoothstep(188.,192.,P.z)*smoothstep(4.,2.,P.y); float cliff=smoothstep(.26,.42,1.-N.y+.12*(big-.5))*(1.-beach);
Surf a=s,b=s;
if(cliff<.98){
  if(beach>.5){ surface(a,9.,p,T,B,vec3(1.08,1.02,.94),1.); a.alb*=mix(.86,1.12,big); float wash=smoothstep(${(SEA + 0.62).toFixed(2)},${(SEA + 0.12).toFixed(2)},P.y+.12*sin(p.x*.09+uTime*.35)+.08*big); a.alb*=1.-.52*wash; a.rough=mix(a.rough,.16,wash); a.N=normalize(mix(a.N,N,wash*.8));
    if(px<.12){ vec2 g=p/.9; vec2 c=floor(g); float h=hash2(c); if(h>.74){ vec2 q=fract(g)-.5; float foot=smoothstep(.2,.12,length(q*vec2(1.,.55))); a.alb*=1.-.22*foot*(1.-wash); } }
    float o=P.z-${WATERLINE.toFixed(1)}; if(o>-13.){ vec2 w=swash(p,o); a.alb=mix(a.alb*mix(1.,.62,w.y),vec3(.72),w.x); a.rough=mix(mix(a.rough,.05,w.y),.9,w.x); a.N=normalize(mix(a.N,N,w.y*.95)); } }
  else if(P.x>${(APRON.right - 120).toFixed(1)}&&P.z>-425.&&P.y>-.2){ surface(a,1.,p,T,B,vec3(.62,.61,.6),1.); a.alb*=mix(.7,1.15,big); }
  else meadow(a,p,T,B,px,big,cliff*.6);
}
if(cliff>.02){ vec2 m; vec3 T2,B2; faces(P,N,m,T2,B2); surface(b,10.,m,T2,B2,vec3(.95,.86,.76),1.2); b.alb*=mix(.7,1.15,vnoise(vec2(P.y*.35,big*3.))); }
s=a; s.alb=mix(a.alb,b.alb,cliff); s.N=normalize(mix(a.N,b.N,cliff)); s.rough=mix(a.rough,b.rough,cliff); s.ao=mix(a.ao,b.ao,cliff);
s.alb*=mix(1.,.6,uWet*(1.-beach*.4));`,
  })

/** The sea. Depth is worked out from the shape of the beach, so shallows turn turquoise and foam follows the shore. */
export const seaMaterial = () =>
  material({
    name: "sea",
    vertex: "",
    head: `${SURFACE}${SWASH}
float swell(vec2 p){ return vnoise(p*.11+vec2(uTime*.22,uTime*.1))*.6+vnoise(p*.27-vec2(uTime*.2,-uTime*.31))*.28+vnoise(p*.83+vec2(uTime*.5,uTime*.42))*.12; }
float bed(vec2 p){ float s=p.y-199.; float w=max(smoothstep(545.,600.,p.x),smoothstep(566.,570.,-p.x)); return max(w*9.,-.78+.84*smoothstep(0.,40.,s)+11.*smoothstep(38.,190.,s)); }`,
    fragment: /* glsl */ `
vec2 p=P.xz; float dist=distance(P,cameraPosition),lod=smoothstep(900.,60.,dist); float e=mix(1.6,.35,lod); float h=swell(p); vec2 g=vec2(swell(p+vec2(e,0.))-h,swell(p+vec2(0.,e))-h)/e;
if(lod>.5){ float r=vnoise(p*2.7+uTime*vec2(.9,-.7)); g+=(vec2(vnoise((p+vec2(.12,0.))*2.7+uTime*vec2(.9,-.7)),vnoise((p+vec2(0.,.12))*2.7+uTime*vec2(.9,-.7)))-r)*.34*lod; }
s.N=normalize(vec3(-g.x*1.15,1.,-g.y*1.15)); float d=max(bed(p),0.);
vec3 deep=vec3(.004,.022,.034),clear=vec3(.03,.22,.22); vec3 body=mix(clear,deep,1.-exp(-d*.42)); vec3 light=textureLod(uIrr,vec2(.5,.95),0.).rgb+uSunCol*max(uSun.y,0.)*.6;
s.alb=vec3(0.); s.emit=body*light*.32*(.75+.5*h); s.rough=mix(.16,.07,lod); s.f0=vec3(.02);
float line=sin(d*9.-uTime*.9+vnoise(p*.12)*5.)*.5+.5; float foam=smoothstep(.75,.0,d)*smoothstep(.45,.95,line*.6+vnoise(p*1.3+uTime*.2)*.6); foam=max(foam,smoothstep(.79,.9,h)*.35*smoothstep(3.,8.,d)); foam=clamp(foam*(.55+.7*vnoise(p*5.)),0.,1.);
if(d<.5){ // the last few metres are a film of water over wet sand, the same as on the beach side of the line
  float thin=smoothstep(.24,.0,d); foam=max(foam*(1.-thin),swash(p,p.y-${WATERLINE.toFixed(1)}).x*smoothstep(.5,.15,d));
  Surf f=surf(); surface(f,9.,p,vec3(1,0,0),vec3(0,0,1),vec3(1.08,1.02,.94),1.); s.alb=f.alb*.3*thin; s.emit*=1.-thin; s.N=normalize(mix(s.N,vec3(0,1,0),thin*.85)); }
s.alb=mix(s.alb,vec3(.74),foam); s.rough=mix(s.rough,.9,foam); s.emit*=1.-foam;
if(uReflectOn>.5&&abs(uReflectY-P.y)<.6){ s.seen=vec4(mirrored(P,s.N.xz*vec2(.12,-.2)),.9*smoothstep(700.,250.,dist)*(1.-foam)); }`,
  })

export function sea() {
  const g = new PlaneGeometry(9000, 9000, 24, 24).rotateX(-Math.PI / 2).translate(0, SEA, 0)
  return new Mesh(g, seaMaterial())
}

const WORD = "AAYUSH", HIGH = 17, WIDE = HIGH * 0.6, STEP = WIDE + HIGH * 0.26
/** Where each letter of the name on the hill stands: its left edge, foot and depth. */
const letters = [...WORD].map((letter, i) => {
  const x = SIGN_SPOT.x - (WORD.length * STEP - HIGH * 0.26) / 2 + i * STEP, z = SIGN_SPOT.z - 5 * Math.sin((i / (WORD.length - 1)) * Math.PI)
  return { letter, x, y: land(x + WIDE / 2, z) + 1.6, z }
})
/** The floodlights at their feet, as pools of light for `lampLight`. */
export const floods = letters.flatMap(({ x, z }) => [0.15, 0.85].map((u) => ({ x: x + u * WIDE, z: z + 5, r: 8.5, color: [2.4, 2.2, 1.85] })))

// Strokes from one point to another, in shares of a letter's width and height. T is half a stroke's width.
const T = 0.1417
const STROKES = {
  A: [[T, 0, 0.5, 1], [1 - T, 0, 0.5, 1], [0.25, 0.3, 0.75, 0.3]],
  Y: [[0.5, 0.42, T, 1], [0.5, 0.42, 1 - T, 1], [0.5, 0, 0.5, 0.46]],
  U: [[T, 0, T, 1], [1 - T, 0, 1 - T, 1], [0, 0.085, 1, 0.085]],
  S: [[0, 0.085, 1, 0.085], [1 - T, 0.085, 1 - T, 0.5], [0, 0.5, 1, 0.5], [T, 0.5, T, 0.915], [0, 0.915, 1, 0.915]],
  H: [[T, 0, T, 1], [1 - T, 0, 1 - T, 1], [0, 0.5, 1, 0.5]],
}

/** The name on the hill, in ribbed white panels on steel frames, lit from the ground. */
export function hillSign() {
  const b = new Build(), d = 0.35
  for (const { letter, x, y, z } of letters) {
    const first = b.pos.length / 3
    b.paint("#f6f4ee", { rough: 0.7, surface: "metal" })
    for (const [x0, y0, x1, y1] of STROKES[letter]) {
      const ax = x + x0 * WIDE, ay = y + y0 * HIGH, bx = x + x1 * WIDE, by = y + y1 * HIGH, half = 0.085 * HIGH, up = by - ay
      const h = (half * Math.hypot(bx - ax, up)) / (up || 1) // upright strokes are cut level, flat ones upright
      const c = up ? [[ax - h, ay], [ax + h, ay], [bx + h, by], [bx - h, by]] : [[ax, ay - half], [bx, by - half], [bx, by + half], [ax, ay + half]]
      b.quad(...c.map(([u, v]) => [u, v, z + d])).quad(...[c[1], c[0], c[3], c[2]].map(([u, v]) => [u, v, z - d]))
      c.forEach(([u, v], k) => { const [m, n] = c[(k + 1) % 4]; b.quad([u, v, z - d], [m, n, z - d], [m, n, z + d], [u, v, z + d]) })
    }
    // Brightest at the foot, and dark behind.
    for (let i = first; i < b.pos.length / 3; i++) b.kind[i * 4 + 1] = b.nor[i * 3 + 2] < -0.5 ? 0 : 5.8 - 5 * ((b.pos[i * 3 + 1] - y) / HIGH)
    b.paint("#5b5f61", { rough: 0.7, metal: 0.4 })
    for (const u of [0.12, 0.88]) b.tube([x + u * WIDE, y - 3, z - 0.6], [x + u * WIDE, y + HIGH * 0.95, z - 0.6], 0.16, 0.16, 5).tube([x + u * WIDE, y + HIGH * 0.8, z - 0.6], [x + u * WIDE, land(x + u * WIDE, z - 8) - 0.3, z - 8], 0.13, 0.13, 5)
  }
  for (const f of floods) b.move(f.x, land(f.x, f.z), f.z).paint("#24282a", { rough: 0.6, metal: 0.4 }).box(0, -0.4, 0, 1.3, 1, 0.5).paint("#fff3d9", { glow: 0.45 }).box(0, 0.22, -0.27, 1.05, 0.3, 0.08)
  return b.move().geometry()
}

/** Trees and scrub on the slopes, kept clear of roads and water. */
export function wild() {
  const r = dice(404), trees = [], scrub = []
  for (let i = 0; i < 12000 && trees.length + scrub.length < 6400; i++) {
    const far = r.chance(0.3), x = r.range(-1, 1) * (far ? 1300 : 820), z = r.range(far ? -1500 : -1080, 200), y = land(x, z)
    if ((x > EDGE.left - 62 && x < APRON.right + 6 && z > EDGE.back - 66) || y < 1 || Math.hypot(land(x + 2, z) - y, land(x, z + 2) - y) > 1.5) continue
    let clear = Math.hypot((x - SIGN_SPOT.x) * 0.55, z - SIGN_SPOT.z) > 44
    eachRoad(x, z, (road, _i, _t, a) => { if (Math.abs(a) < road.half + 4) clear = false })
    if (!clear) continue
    const spot = { x, y: y - 0.12, z, turn: r() * 6.28, kind: r.int(0, 2) }
    if (r.chance(0.42)) trees.push({ ...spot, scale: r.range(0.8, 1.5) })
    else scrub.push({ ...spot, scale: r.range(0.5, 1.6) })
  }
  return { trees, scrub }
}
