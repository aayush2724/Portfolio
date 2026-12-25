import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Vector3, Vector4 } from "three"
import { material } from "../gfx/shared"
import { MODELS, buildModel } from "./models"

// Paints the cars of models.js. Each view of a car is drawn once on a sheet and projected onto its body.
// First sheet: red = black trim, green = glass, blue = gaps. Second sheet: red and white lamps.
const W = 2048, H = 1600, S = W / 5.4, F = 480
const VIEW = { side: [S, W / 2, 610], top: [S, W / 2, 1050], front: [F, 512, 1590], rear: [F, 1536, 1590] }
const RED = "#f00", GREEN = "#0f0", BLUE = "#00f"
/** Where one drawing takes over from the next, and how much tall bodies are squeezed to fit the sheet. */
const zones = (s) => ({ front: [1.45, 0.22, 0.86], rear: [-1.5, 0.22, 1], side: [0.95, 0.66, 0.5], tall: [1, 1], ...s.zone })

function sheet(scale, [sideways, ends, along = 1]) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")
  canvas.width = W * scale
  canvas.height = H * scale
  g.fillStyle = "#000"
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.globalCompositeOperation = "lighter"
  g.lineJoin = g.lineCap = "round"
  const trace = (points, open, soft) => {
    g.beginPath()
    g.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) {
      const p = points[Math.max(i - 2, 0)], a = points[i - 1], b = points[i], c = points[Math.min(i + 1, points.length - 1)]
      if (soft) g.bezierCurveTo(a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1])
      else g.lineTo(b[0], b[1])
    }
    if (!open) g.closePath()
  }
  return {
    canvas,
    on(view, draw) {
      const [s, x, y] = VIEW[view], ky = view === "top" ? 0.83 : view === "side" ? sideways : ends
      for (const side of view === "front" || view === "rear" ? [1, -1] : [1]) {
        g.setTransform(s * scale * side * (view === "side" || view === "top" ? along : along < 1 ? 0.78 : 1), 0, 0, -s * scale * ky, x * scale, y * scale)
        draw()
      }
    },
    fill(points, color, round = 0.012) {
      trace(points)
      g.fillStyle = g.strokeStyle = color
      g.lineWidth = round
      g.fill()
      if (round) g.stroke()
    },
    line(points, color, width, soft, open = true) {
      trace(points, open, soft)
      g.strokeStyle = color
      g.lineWidth = width
      g.stroke()
    },
    /** Honeycomb for grilles. */
    comb(points, step = 0.03) {
      g.save()
      trace(points)
      g.clip()
      g.strokeStyle = BLUE
      g.lineWidth = 0.0045
      const row = step * 0.866
      for (let j = 0; j * row < 1.2; j++)
        for (let x = -0.05 + (j % 2) * step * 0.5; x < 1; x += step) {
          g.beginPath()
          for (let i = 0; i < 7; i++) g.lineTo(x + Math.sin((i * Math.PI) / 3) * step * 0.52, j * row + Math.cos((i * Math.PI) / 3) * step * 0.52)
          g.stroke()
        }
      g.restore()
    },
  }
}

const sheets = new Map()
function skin(name, small) {
  const s = MODELS[name], key = `${s.name}${small}`
  if (!sheets.has(key)) {
    const { tall } = zones(s), a = sheet(small ? 0.5 : 1, tall), b = sheet(small ? 0.25 : 0.5, tall)
    for (const [view, v] of Object.entries(s.art)) {
      a.on(view, () => {
        v.trim?.forEach((p) => a.fill(p, RED))
        v.mesh?.forEach((p) => (a.fill(p, RED), small || a.comb(p)))
        v.glass?.forEach((p) => (a.fill(p, GREEN, 0.02), a.line(p, RED, 0.026, false, false)))
        v.lines?.forEach((p) => a.line(p, RED, 0.032))
        v.gaps?.forEach((p) => a.line(p, BLUE, small ? 0.011 : 0.007, true))
        v.handles?.forEach(([x, y, w]) => a.line([[x, y], [x - w, y + 0.006]], BLUE, 0.02))
        v.lens?.forEach((p) => (a.fill(p, GREEN), a.line(p, RED, 0.012, false, false)))
      })
      b.on(view, () => {
        v.white?.forEach((p) => b.fill(p, GREEN, 0.006))
        v.red?.forEach((p) => b.fill(p, RED, 0.006))
      })
    }
    sheets.set(key, [a, b].map(({ canvas }) => Object.assign(new CanvasTexture(canvas), { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: small ? 4 : 8, flipY: false })))
  }
  return sheets.get(key)
}

const size = `vec2(${W}.,${H}.)`, f = F.toFixed(1), k = S.toFixed(2)
/** The paint of one model. With `fleet`, every copy brings its own colour and lamps along. */
export function coat(name, { color = "#b3160e", flake = 0.5, fleet = false } = {}) {
  const { front, rear, side, tall } = zones(MODELS[name]), [tSkin, tLamp] = skin(name, fleet)
  return material({
    name: fleet ? "fleet" : "coat",
    defines: fleet ? { FLEET: "" } : {},
    uniforms: {
      tSkin: { value: tSkin }, tLamp: { value: tLamp },
      uFront: { value: new Vector3(...front) }, uRear: { value: new Vector3(...rear) }, uSide: { value: new Vector3(...side) }, uTall: { value: new Vector3(tall[0], tall[1], tall[2] || 1) },
      uPaint: { value: new Color(color) }, uFlake: { value: flake },
      uLamps: { value: new Vector4(0.6, 0.35, 0, 0) }, // front, rear, brake, reverse
    },
    vary: "varying vec3 vQ; varying vec3 vM; varying float vPart; flat varying vec4 vPaint; flat varying vec4 vLamps;",
    vertHead: "attribute float part; uniform vec3 uPaint; uniform float uFlake; uniform vec4 uLamps;\n#ifdef FLEET\nattribute vec4 aPaint; attribute vec4 aLamps;\n#endif\n",
    vertex: "vQ=position; vM=normal; vPart=part; vPaint=vec4(uPaint,uFlake); vLamps=uLamps;\n#ifdef FLEET\nvPaint=aPaint; vLamps=aLamps;\n#endif\n",
    head: /* glsl */ `
#define FACE ${f}
uniform sampler2D tSkin,tLamp; uniform vec3 uFront,uRear,uSide,uTall;
// Which drawing covers this spot, and where on it.
vec2 sheetUV(vec3 q,vec3 n,out mat3 pick){
  float f=uTall.z<1.?.78*FACE:FACE;
  if(q.z>uFront.x&&n.z>uFront.y&&q.y<uFront.z){ pick=mat3(f,0.,0., 0.,-FACE*uTall.y,0., 0.,0.,0.); return vec2(512.+q.x*f,1590.-q.y*FACE*uTall.y); }
  if(q.z<uRear.x&&n.z<-uRear.y&&q.y<uRear.z){ pick=mat3(f,0.,0., 0.,-FACE*uTall.y,0., 0.,0.,0.); return vec2(1536.+q.x*f,1590.-q.y*FACE*uTall.y); }
  if(abs(n.x)>(q.y>uSide.x?uSide.z:uSide.y)){ pick=mat3(0.,0.,0., 0.,-${k}*uTall.x,0., ${k}*uTall.z,0.,0.); return vec2(1024.+q.z*${k}*uTall.z,610.-q.y*${k}*uTall.x); }
  pick=mat3(0.,-${k}*sign(q.x)*.83,0., 0.,0.,0., ${k}*uTall.z,0.,0.); return vec2(1024.+q.z*${k}*uTall.z,1050.-abs(q.x)*${k}*.83);
}`,
    fragment: /* glsl */ `
vec3 q=vQ,n=normalize(vM); mat3 pick; vec2 uv=sheetUV(q,n,pick)/${size}; vec2 gx=(pick*dFdx(q)).xy/${size},gy=(pick*dFdy(q)).xy/${size};
vec3 k=textureGrad(tSkin,uv,gx,gy).rgb,l=textureGrad(tLamp,uv,gx,gy).rgb;
if(q.y<.13||n.y<-.5&&(abs(q.x)<.56||uTall.z<1.)) k=vec3(1.,0.,0.); // underside
if(vPart>.5){ l=vec3(0.); k=vPart<1.5?vec3(1.,0.,0.):vPart<2.5?vec3(0.,step(n.z,-.8),0.):vec3(0.); }
float nv=max(dot(s.N,V),0.),flake=vPaint.a;
s.alb=vPaint.rgb*mix(.62,1.18,pow(nv,1.3)); s.metal=flake; s.rough=.36; s.coat=1.;
#ifndef FLEET
s.alb*=1.+flake*(hash32(floor(q.xy*520.)+floor(q.z*520.)*vec2(17.,31.)).x-.5)*.5*smoothstep(9.,2.,distance(P,cameraPosition));
#endif
s.alb=mix(s.alb,vec3(.014),k.r); s.metal*=1.-max(k.r,k.g); s.rough=mix(s.rough,.5,k.r); s.coat=mix(s.coat,.12,k.r);
s.alb=mix(s.alb,vec3(.006,.007,.008),k.g); s.rough=mix(s.rough,.06,k.g); s.coat=mix(s.coat,1.,k.g);
s.alb*=1.-.92*k.b; s.coat*=1.-k.b; s.ao*=1.-.7*k.b;
s.emit=l.r*vec3(1.,.035,.02)*(vLamps.y*3.+vLamps.z*14.)+l.g*vec3(1.,.96,.9)*(q.z>0.?vLamps.x:vLamps.w)*9.; s.alb+=l.r*vec3(.35,.01,.01)+l.g*vec3(.5);
if(vPart>2.5){ s.alb=vec3(.9,.8,.4); s.metal=0.; s.emit=vec3(1.,.72,.25)*(.2+2.2*uNight); }`,
    after: "{ vec3 R=reflect(-V,s.N); float F=(.04+.96*pow(1.-nv,5.))*s.coat; col=col*(1.-F)+mirror(R,.0,P,openAt(P))*F; }",
  })
}

const bodies = new Map()
/** The shape of a model at a given fineness, made once. */
export function bodyOf(name, cell) {
  const key = name + cell
  if (!bodies.has(key)) {
    const m = buildModel(name, cell), g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(m.pos), 3))
    g.setAttribute("normal", new BufferAttribute(Int8Array.from(m.nor, (v) => Math.round(v * 127)), 3, true))
    g.setAttribute("part", new BufferAttribute(Uint8Array.from(m.part), 1))
    g.setIndex(new BufferAttribute(m.pos.length > 65535 * 3 ? new Uint32Array(m.index) : new Uint16Array(m.index), 1))
    g.computeBoundingSphere()
    bodies.set(key, g)
  }
  return bodies.get(key)
}
