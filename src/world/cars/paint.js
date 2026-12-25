import { CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Vector4 } from "three"
import { material } from "../gfx/shared"

// Panel gaps, windows, grilles and lamps are drawn once per body, seen from each side, and projected onto it.
// First sheet: red = black trim, green = glass, blue = gaps. Second sheet: red, white and amber lamps.
const LONG = 4.9, W = 2048, S = W / LONG, H = 1600, F = 480
const VIEWS = {
  side: [S, W / 2, 610], // z across, y up
  top: [S, W / 2, 1050], // z across, x up
  front: [F, 512, 1590], // x across, y up
  rear: [F, 1536, 1590],
}
const RED = "#f00", GREEN = "#0f0", BLUE = "#00f"

function sheet(scale) {
  const canvas = document.createElement("canvas")
  canvas.width = W * scale
  canvas.height = H * scale
  const g = canvas.getContext("2d")
  g.fillStyle = "#000"
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.globalCompositeOperation = "lighter"
  const on = (view, draw) => {
    const [s, x, y] = VIEWS[view]
    const twice = view === "front" || view === "rear" ? [1, -1] : [1]
    for (const side of twice) {
      g.save()
      g.setTransform(s * scale * side, 0, 0, -s * scale, x * scale, y * scale)
      draw(g)
      g.restore()
    }
  }
  const path = (points, open) => {
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    if (!open) g.closePath()
  }
  /** A smooth line through the points. */
  const flow = (points) => {
    g.beginPath()
    g.moveTo(...points[0])
    for (let i = 0; i < points.length - 1; i++) {
      const p = points[Math.max(i - 1, 0)], a = points[i], b = points[i + 1], c = points[Math.min(i + 2, points.length - 1)]
      g.bezierCurveTo(a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1])
    }
  }
  const fill = (points, color, round = 0.012) => {
    path(points)
    g.fillStyle = color
    g.fill()
    if (round) line(points, color, round, false)
  }
  const line = (points, color, width, open = true, smooth = false) => {
    if (smooth) flow(points)
    else path(points, open)
    g.strokeStyle = color
    g.lineWidth = width
    g.lineJoin = g.lineCap = "round"
    g.stroke()
  }
  return { canvas, g, on, fill, line }
}

/** Honeycomb for grilles, drawn as the gaps between dark cells. */
function mesh(g, points, color, step = 0.028) {
  g.save()
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.clip()
  g.strokeStyle = color
  g.lineWidth = 0.004
  for (let y = 0; y < 1; y += step * 0.866)
    for (let x = -0.05 + (Math.round(y / (step * 0.866)) % 2) * step * 0.5; x < 1; x += step) {
      g.beginPath()
      for (let i = 0; i < 7; i++) g.lineTo(x + Math.sin((i * Math.PI) / 3) * step * 0.52, y + Math.cos((i * Math.PI) / 3) * step * 0.52)
      g.stroke()
    }
  g.restore()
}

const ART = {
  gt(a, b, s) {
    const gap = 0.007, [main, duct, band, , diffuser, vent, fender] = s.cuts.map((c) => c.at)
    a.on("side", () => {
      a.fill([[0.63, 0.965], [0.32, 1.115], [0.08, 1.188], [-0.3, 1.212], [-0.68, 1.17], [-1.1, 1.05], [-1.0, 0.985], [-0.4, 0.962]], GREEN, 0.02)
      a.line([[0.7, 0.955], [0.33, 1.13], [0.08, 1.208], [-0.3, 1.234], [-0.7, 1.19], [-1.19, 1.05], [-1.02, 0.97], [-0.4, 0.946], [0.7, 0.952]], RED, 0.012, true, true)
      a.line([[-0.58, 0.95], [-0.7, 1.2]], RED, 0.03)
      a.line([[0.66, 0.24], [0.7, 0.42], [0.72, 0.7], [0.66, 0.93]], BLUE, gap, true, true)
      a.line([[0.66, 0.24], [-0.5, 0.235], [-0.64, 0.42], [-0.7, 0.7], [-0.62, 0.95]], BLUE, gap, true, true)
      a.line([[-0.36, 0.775], [-0.56, 0.785]], BLUE, 0.02)
      a.line([[-1.62, 0.83], [-1.62, 0.93], [-1.76, 0.93], [-1.76, 0.83], [-1.62, 0.83]], BLUE, 0.005, true, true)
      a.fill([[2.4, 0.19], [-2.4, 0.19], [-2.4, 0], [2.4, 0]], RED, 0)
      a.fill(fender, RED)
      a.line([[1.9, 0.6], [1.86, 0.5], [1.84, 0.4]], BLUE, gap)
    })
    a.on("top", () => {
      a.fill([[0.98, 0], [0.95, 0.3], [0.8, 0.52], [0.68, 0.625], [0.2, 0.5], [0.17, 0.3], [0.17, 0]], GREEN, 0.012)
      a.line([[1.0, 0], [0.97, 0.32], [0.82, 0.54], [0.69, 0.645], [0.18, 0.52], [0.145, 0.3], [0.145, 0]], RED, 0.03, true)
      a.fill([[-0.72, 0], [-0.72, 0.46], [-1.3, 0.43], [-1.66, 0.36], [-1.72, 0]], GREEN, 0.02)
      a.line([[-0.7, 0], [-0.7, 0.49], [-1.3, 0.46], [-1.7, 0.385], [-1.75, 0]], RED, 0.028, true)
      a.line([[0.98, 0.66], [1.4, 0.6], [1.9, 0.52], [2.08, 0.42], [2.13, 0]], BLUE, gap, true, true)
      a.line([[-1.72, 0.42], [-1.84, 0.7], [-2.2, 0.72]], BLUE, gap, true, true)
      a.fill([[1.18, 0.2], [1.42, 0.17], [1.42, 0.3], [1.2, 0.33]], RED, 0.02) // bonnet vents
      for (let i = 0; i < 4; i++) a.line([[1.2 + i * 0.06, 0.2], [1.2 + i * 0.06, 0.33]], BLUE, 0.01)
    })
    a.on("front", (g) => {
      a.fill(main, RED)
      a.fill(duct, RED)
      mesh(g, main, BLUE)
      mesh(g, duct, BLUE)
      a.fill(s.lamp, GREEN)
      a.line(s.lamp, RED, 0.012, false)
      a.fill([[0, 0.15], [0.95, 0.15], [0.95, 0], [0, 0]], RED, 0)
      a.line([[0, 0.575], [0.45, 0.575], [0.55, 0.52], [0.93, 0.545]], BLUE, 0.005)
    })
    b.on("front", () => {
      b.line([[0.52, 0.632], [0.63, 0.656], [0.8, 0.7], [0.885, 0.704]], GREEN, 0.011)
      for (let i = 0; i < 3; i++) b.fill([[0.6 + i * 0.085, 0.622 + i * 0.019], [0.65 + i * 0.085, 0.634 + i * 0.019], [0.652 + i * 0.085, 0.65 + i * 0.019], [0.604 + i * 0.085, 0.64 + i * 0.019]], "#0a0", 0.008)
    })
    a.on("rear", (g) => {
      a.fill(band, RED)
      a.fill(diffuser, RED)
      a.fill(vent, RED)
      mesh(g, vent, BLUE, 0.024)
      a.fill([[0, 0.605], [0.255, 0.605], [0.255, 0.49], [0, 0.49]], RED, 0)
      a.line([[0, 0.42], [0.62, 0.42], [0.78, 0.5], [0.92, 0.66]], BLUE, 0.006)
      a.line([[0, 0.9], [0.78, 0.885], [0.9, 0.86]], BLUE, 0.006)
    })
    b.on("rear", () => {
      b.line([[0, 0.812], [0.69, 0.806], [0.9, 0.764]], RED, 0.016)
      b.line([[0.46, 0.79], [0.7, 0.783], [0.89, 0.745]], "#700", 0.014)
      b.line([[0.3, 0.355], [0.42, 0.355]], GREEN, 0.012)
      b.line([[0.74, 0.79], [0.88, 0.757]], "#00c", 0.006)
    })
  },
}

/** Draws the two sheets for a body. */
export function skin(spec, { small = false } = {}) {
  const a = sheet(small ? 0.5 : 1), b = sheet(0.5)
  ART[spec.name](a, b, spec)
  return [a, b].map(({ canvas }) => {
    const t = new CanvasTexture(canvas)
    Object.assign(t, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, flipY: false })
    return t
  })
}

const SHEETS = /* glsl */ `
uniform sampler2D tSkin,tLamp;
// Which drawing covers this spot, and where on it.
vec2 sheetUV(vec3 q,vec3 n,out mat3 pick){
  if(q.z>1.45&&n.z>.22&&q.y<.86){ pick=mat3(${F.toFixed(1)},0.,0., 0.,-${F.toFixed(1)},0., 0.,0.,0.); return vec2(512.+q.x*${F.toFixed(1)},1590.-q.y*${F.toFixed(1)}); }
  if(q.z<-1.5&&n.z<-.22&&q.y<.97){ pick=mat3(${F.toFixed(1)},0.,0., 0.,-${F.toFixed(1)},0., 0.,0.,0.); return vec2(1536.+q.x*${F.toFixed(1)},1590.-q.y*${F.toFixed(1)}); }
  if(abs(n.x)>(q.y>.95?.5:.66)){ pick=mat3(0.,0.,0., 0.,-${S.toFixed(2)},0., ${S.toFixed(2)},0.,0.); return vec2(1024.+q.z*${S.toFixed(2)},610.-q.y*${S.toFixed(2)}); }
  pick=mat3(0.,-${S.toFixed(2)}*sign(q.x),0., 0.,0.,0., ${S.toFixed(2)},0.,0.); return vec2(1024.+q.z*${S.toFixed(2)},1050.-abs(q.x)*${S.toFixed(2)});
}`

/** Clear-coated car paint, with everything the drawings say on top. */
export const carPaint = ([tSkin, tLamp], { color = "#b3160e", flake = 0.5 } = {}) =>
  material({
    name: "car",
    uniforms: {
      tSkin: { value: tSkin },
      tLamp: { value: tLamp },
      uPaint: { value: new Color(color) },
      uFlake: { value: flake },
      uLamps: { value: new Vector4(0.6, 0.35, 0, 0) }, // front, rear, brake, reverse
    },
    vary: "varying vec3 vQ; varying vec3 vM;",
    vertex: "vQ=position; vM=normal;",
    head: `${SHEETS} uniform vec3 uPaint; uniform float uFlake; uniform vec4 uLamps;`,
    fragment: /* glsl */ `
vec3 q=vQ,n=normalize(vM); mat3 pick; vec2 uv=sheetUV(q,n,pick)/vec2(${W}.,${H}.); vec2 gx=(pick*dFdx(q)).xy/vec2(${W}.,${H}.),gy=(pick*dFdy(q)).xy/vec2(${W}.,${H}.);
vec3 k=textureGrad(tSkin,uv,gx,gy).rgb,l=textureGrad(tLamp,uv,gx,gy).rgb;
bool pod=abs(q.x)>.9&&q.y>.87; if(pod){ k=vec3(0.,step(n.z,-.8),0.); l=vec3(0.); }
if(q.y<.13||abs(q.x)<.56&&n.y<-.5) k=vec3(1.,0.,0.); // underside
float nv=max(dot(s.N,V),0.);
vec3 fl=hash32(floor(q.xy*520.)+floor(q.z*520.)*vec2(17.,31.))-.5;
s.alb=uPaint*mix(.62,1.18,pow(nv,1.3)); s.metal=uFlake; s.rough=.36; s.coat=1.; s.alb*=1.+uFlake*fl.x*.5*smoothstep(9.,2.,distance(P,cameraPosition));
s.alb=mix(s.alb,vec3(.014),k.r); s.metal*=1.-max(k.r,k.g); s.rough=mix(s.rough,.5,k.r); s.coat=mix(s.coat,.12,k.r);
s.alb=mix(s.alb,vec3(.006,.007,.008),k.g); s.rough=mix(s.rough,.06,k.g); s.coat=mix(s.coat,1.,k.g);
s.alb*=1.-.92*k.b; s.coat*=1.-k.b; s.ao*=1.-.7*k.b;
bool ahead=q.z>0.; float white=ahead?uLamps.x:uLamps.w;
s.emit=l.r*vec3(1.,.035,.02)*(uLamps.y*3.+uLamps.z*14.)+l.g*vec3(1.,.96,.9)*white*9.; s.alb+=l.r*vec3(.35,.01,.01)+l.g*vec3(.5);`,
    after: /* glsl */ `
{ vec3 R=reflect(-V,s.N); float F=(.04+.96*pow(1.-nv,5.))*s.coat; col=col*(1.-F)+mirror(R,.0,P,openAt(P))*F; }`,
  })
