import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three"
import { material } from "../gfx/shared"

export const FONT = { bold: "800 100px Inter, 'Segoe UI', Arial, sans-serif", thin: "300 100px Inter, 'Segoe UI', Arial, sans-serif", serif: "400 100px 'Instrument Serif', Georgia, serif", mono: "700 100px 'JetBrains Mono', monospace", fat: "400 100px Lilita, 'Arial Black', Impact, sans-serif" }

/** Flat pictures in the world: shop names, posters, screens. All of them share one painted sheet. */
export default class Boards {
  constructor(size = 2048) {
    this.canvas = Object.assign(document.createElement("canvas"), { width: size, height: size })
    this.g = this.canvas.getContext("2d")
    this.size = size
    this.x = this.y = this.row = 0
    this.pos = []
    this.uv = []
    this.nor = []
    this.glow = []
    this.index = []
  }

  /** Reserves part of the sheet and lets `paint(g, w, h)` fill it. */
  art(w, h, paint) {
    if (this.x + w > this.size) { this.x = 0; this.y += this.row; this.row = 0 }
    if (this.y + h > this.size) throw new Error("The board sheet is full")
    const { g, x, y, size } = this
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    paint(g, w, h)
    g.restore()
    this.x += w
    this.row = Math.max(this.row, h)
    return [(x + 1) / size, (y + 1) / size, (x + w - 1) / size, (y + h - 1) / size]
  }

  /** Lettering that fills its strip. */
  text(words, { font = FONT.bold, color = "#fff", back = "#0b0c0e", w = 512, h = 96, pad = 0.14 } = {}) {
    return this.art(w, h, (g) => {
      g.fillStyle = back
      g.fillRect(0, 0, w, h)
      g.fillStyle = color
      g.textAlign = "center"
      g.textBaseline = "middle"
      const size = h * (1 - pad * 2) * 1.05
      g.font = font.replace("100px", `${size}px`)
      g.fillText(words, w / 2, h * 0.53, w * 0.92)
    })
  }

  /** Hangs a picture. It faces +z before being turned; `glow` 0..1 is how brightly it is lit at night, above 1 it is a screen. */
  hang(art, { x, y, z, w, h, turn = 0, tilt = 0, glow = 0.5 }) {
    const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), i = this.pos.length / 3
    for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) {
      const a = (u - 0.5) * w, b = (0.5 - v) * h
      this.pos.push(x + a * c + b * st * s, y + b * ct, z - a * s + b * st * c)
      this.nor.push(s * ct, -st, c * ct)
      this.uv.push(art[0] + (art[2] - art[0]) * u, art[1] + (art[3] - art[1]) * v)
      this.glow.push(glow)
    }
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    return this
  }

  geometry() {
    const g = new BufferGeometry()
    for (const [name, data, n] of [["position", this.pos, 3], ["normal", this.nor, 3], ["uv", this.uv, 2], ["glow", this.glow, 1]]) g.setAttribute(name, new BufferAttribute(new Float32Array(data), n))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }

  material() {
    const sheet = new CanvasTexture(this.canvas)
    Object.assign(sheet, { flipY: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
    return material({
      name: "boards",
      uniforms: { tSheet: { value: sheet } },
      vary: "varying vec2 vUv; varying float vGlow;",
      vertHead: "attribute float glow;",
      vertex: "vUv=uv; vGlow=glow;",
      head: "uniform sampler2D tSheet;",
      fragment: "vec3 t=texture2D(tSheet,vUv).rgb; t*=t; s.alb=t*(vGlow>1.?.25:.85); s.rough=.45; s.emit=t*(vGlow>1.?vGlow*(.55+1.1*uNight):vGlow*2.6*uNight);",
    })
  }
}

const HUES = [["#0f1b4c", "#3f6bff"], ["#3b0d2e", "#ff4d8d"], ["#06281f", "#1fd6a1"], ["#2b1604", "#ff9b3d"], ["#1b1035", "#9a6bff"], ["#2d0707", "#ff5a4d"], ["#04222d", "#2cc4ee"], ["#23230a", "#e8d44a"]]
/** A poster for one of the portfolio's projects. */
export function poster(boards, project, i, w = 512, h = 256) {
  const [dark, light] = HUES[i % HUES.length]
  return boards.art(w, h, (g) => {
    const wash = g.createLinearGradient(0, 0, w, h)
    wash.addColorStop(0, dark)
    wash.addColorStop(1, light)
    g.fillStyle = wash
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.16
    g.strokeStyle = "#fff"
    g.lineWidth = h * 0.02
    for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(w * 0.86, h * 0.3, h * (0.12 + k * 0.13), 0, 7); g.stroke() }
    g.globalAlpha = 1
    g.fillStyle = "#fff"
    g.textBaseline = "alphabetic"
    g.font = FONT.bold.replace("100px", `${h * 0.27}px`)
    g.fillText(project.name, w * 0.06, h * 0.5, w * 0.88)
    g.font = FONT.thin.replace("300", "500").replace("100px", `${h * 0.088}px`)
    g.fillText(project.tagline, w * 0.065, h * 0.66, w * 0.86)
    g.globalAlpha = 0.85
    g.font = FONT.mono.replace("100px", `${h * 0.066}px`)
    g.fillText(project.tags.slice(0, 3).join("  /  "), w * 0.065, h * 0.86, w * 0.86)
  })
}
