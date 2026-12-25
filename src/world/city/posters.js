import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three"
import { caseStudies } from "../../data/caseStudies"
import { built } from "../gfx/build"
import { FONT } from "./boards"

// Pictures on things that can be knocked over: advertising stands, bus shelters and the street names on signal arms.
// They are part of each copy, so they leave with it.

const AVENUES = ["Alpha Ave", "Binary Ave", "Cache Ave", "Delta Ave", "Main Blvd", "Fetch Ave", "Graph Ave", "Heap Ave", "Index Ave"]
const STREETS = ["Hill St", "Kernel St", "Lambda St", "Matrix St", "Node St", "Octal St", "Parser St", "Queue St", "Ocean Dr"]
const W = 256, H = 384, STRIP = 51

const ring = (g, x, y, r, fill, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (line) { g.lineWidth = line; g.strokeStyle = fill; g.stroke() } else { g.fillStyle = fill; g.fill() } }
const shape = (g, fill, ...points) => { g.fillStyle = fill; g.beginPath(); points.forEach(([x, y]) => g.lineTo(x, y)); g.fill() }
const wash = (g, ...stops) => { const w = g.createLinearGradient(0, 0, 0, H); stops.forEach((c, i) => w.addColorStop(i / (stops.length - 1), c)); g.fillStyle = w; g.fillRect(0, 0, W, H) }
/** Two lines at the foot of a poster. */
const words = (g, big, small, ink = "#fff", font = FONT.bold) => {
  g.fillStyle = ink
  g.textAlign = "left"
  g.font = font.replace("100px", "46px")
  g.fillText(big, 20, 326, W - 40)
  g.font = "500 17px Inter, 'Segoe UI', Arial, sans-serif"
  g.fillText(small, 21, 354, W - 42)
}
const project = (i, dark, light, line) => (g) => {
  wash(g, light, dark)
  for (let k = 0; k < 9; k++) ring(g, 190, 96, 14 + k * 21, line, k === 0 ? 0 : 4)
  words(g, caseStudies[i].name, caseStudies[i].tagline)
}
const ART = [
  project(0, "#0f1b4c", "#3f6bff", "rgba(255,255,255,.35)"),
  (g) => { // a street race
    wash(g, "#10141c", "#2b1430")
    for (let k = 0; k < 7; k++) shape(g, k % 2 ? "#ffb43a" : "#ff5a2e", [-20, 60 + k * 26], [276, -60 + k * 34], [276, -52 + k * 34], [-20, 70 + k * 26])
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { g.fillStyle = "#f4f4f0"; g.fillRect(i * 16, 246 + j * 16, 16, 16) }
    words(g, "BAY LOOP", "Street race, every night")
  },
  (g) => { // coffee seen from above
    wash(g, "#f0dfc4", "#e2c79f")
    ring(g, 128, 142, 98, "#fffaf0")
    ring(g, 128, 142, 74, "#5a2f1a")
    ring(g, 128, 142, 74, "#a8693c", 9)
    ring(g, 118, 132, 30, "#c98f5c", 7)
    words(g, "Kernel Coffee", "Open until late", "#43210f", FONT.serif)
  },
  project(1, "#06281f", "#1fb890", "rgba(255,255,255,.3)"),
  (g) => { // the wheel at sunset
    wash(g, "#ff8a4a", "#ff5f6d", "#5b2a6e")
    ring(g, 176, 210, 62, "#ffd98a")
    ring(g, 112, 130, 84, "#fff3df", 6)
    for (let k = 0; k < 12; k++) { const a = k * 0.5236, x = 112 + Math.cos(a) * 84, y = 130 + Math.sin(a) * 84; shape(g, "#fff3df", [112, 128], [x, y - 1], [x, y + 1], [112, 132]); ring(g, x, y + 5, 8, "#fff3df") }
    shape(g, "#fff3df", [112, 126], [70, 262], [80, 262], [112, 146], [144, 262], [154, 262])
    words(g, "Golden Pier", "The big wheel turns every day", "#fff6e6", FONT.fat)
  },
  (g) => { // ice cream
    wash(g, "#ffd3dc", "#ff9fb4")
    shape(g, "#d79a55", [74, 168], [182, 168], [128, 284])
    ring(g, 98, 142, 42, "#8fd6b8")
    ring(g, 158, 142, 42, "#fff4dc")
    ring(g, 128, 92, 44, "#7c4a32")
    words(g, "Gelato", "Twelve flavours by the sea", "#6b1f38", FONT.serif)
  },
  (g) => { // a sail on the bay
    wash(g, "#bfe6f2", "#58b4d6", "#12546f")
    shape(g, "#ffffff", [132, 44], [132, 214], [40, 214])
    shape(g, "#e0503a", [142, 74], [142, 214], [206, 214])
    shape(g, "#17323f", [46, 224], [216, 224], [190, 250], [72, 250])
    for (let k = 0; k < 6; k++) ring(g, 20 + k * 46, 268, 26, "rgba(255,255,255,.22)", 5)
    words(g, "Marina", "Boats and jet skis for rent")
  },
  project(2, "#3b0d2e", "#ff4d8d", "rgba(255,255,255,.3)"),
]
export const COUNT = ART.length

function sheet() {
  const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 }), g = c.getContext("2d")
  ART.forEach((paint, i) => {
    g.save()
    g.translate((i % 4) * W, Math.floor(i / 4) * H)
    g.beginPath()
    g.rect(0, 0, W, H)
    g.clip()
    paint(g)
    g.restore()
  })
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.font = "700 38px Inter, 'Segoe UI', Arial, sans-serif"
  ;[...AVENUES, ...STREETS].forEach((name, i) => {
    const x = (i % 4) * W, y = H * 2 + Math.floor(i / 4) * STRIP
    g.fillStyle = "#0f5a34"
    g.fillRect(x, y, W, STRIP)
    g.strokeStyle = g.fillStyle = "#f2f6f2"
    g.lineWidth = 2.5
    g.strokeRect(x + 4, y + 4, W - 8, STRIP - 8)
    g.fillText(name, x + W / 2, y + STRIP / 2 + 2, W - 30)
  })
  const t = new CanvasTexture(c)
  Object.assign(t, { flipY: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
  return t
}

/** Marks in `look[7]`, after the three lamps of a traffic light. */
export const PICTURE = { stand: 4, shelter: 5, street: 6 }

/** `built` with pictures. Each copy's `extra` says which: posters front and back, or for a signal its avenue, street and direction. */
export const pictured = (options = {}) => {
  const { vary = "", vertex = "", fragment = "", ...rest } = options
  return built({
    ...rest,
    uniforms: { tPics: { value: sheet() } },
    vary: `varying vec3 vPic; ${vary}`,
    vertHead: "attribute vec4 extra;",
    vertex: /* glsl */ `float pic=floor(kind.w*255.+.5); vPic=vec3(0.,0.,-1.);
if(pic==${PICTURE.stand}.&&abs(n.z)>.5) vPic=vec3(.5+p.x*sign(n.z)/1.1,1.-(p.y-.5)/1.8,n.z>0.?extra.x:extra.y);
if(pic==${PICTURE.shelter}.&&abs(n.x)>.5) vPic=vec3(.5-(p.z+.05)*sign(n.x)/1.15,1.-(p.y-.35)/1.85,n.x>0.?extra.x:extra.y);
if(pic==${PICTURE.street}.&&abs(n.z)>.5) vPic=vec3(.5+(p.x+1.9)*sign(n.z)/1.9,1.-(p.y-6.12)/.42,100.+(extra.z>.5?9.+extra.y:extra.x));
${vertex}`,
    head: "uniform sampler2D tPics;",
    fragment: /* glsl */ `${fragment}
if(vPic.z>-.5){ float k=floor(vPic.z+.5); bool name=k>=100.; if(name) k-=100.; vec2 at=clamp(vPic.xy,.01,.99)+vec2(mod(k,4.),floor(k/4.)); vec2 uv=name?vec2(at.x*.25,(${H * 2}.+at.y*${STRIP}.)/1024.):vec2(at.x*.25,at.y*.375);
  vec3 t=texture2D(tPics,uv).rgb; t*=t; s.alb=t*(name?.8:.35); s.rough=name?.4:.12; s.metal=0.; s.emit=name?t*.35*uNight:t*(.35+1.9*uNight); }`,
  })
}
