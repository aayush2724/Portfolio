import { WebGLRenderTarget } from "three"
import { lowPowerNow } from "../context/motion"
import { NOISE } from "./gfx/shared"
import { pass } from "./gfx/pass"

const KEY = "aayush-island-graphics"
export const LEVELS = ["low", "medium", "high"]

export function savedLevel() {
  try {
    const level = localStorage.getItem(KEY)
    return LEVELS.includes(level) ? level : null
  } catch {
    return null
  }
}
export function saveLevel(level) {
  try {
    if (level) localStorage.setItem(KEY, level)
    else localStorage.removeItem(KEY)
  } catch {
    /* The choice lasts for this session only. */
  }
}

/** Milliseconds this graphics chip needs for a fixed piece of work, or Infinity when it only pretends to be one. */
function measure(renderer) {
  let work, target
  try {
    const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info")
    if (info && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) return Infinity
    work = pass(`${NOISE} uniform float k; void main(){ float s=0.; vec2 p=uv*40.+k; for(int i=0;i<24;i++){ s+=fbm(p+s); p=p.yx*1.07+.3; } gl_FragColor=vec4(s/24.); }`, { k: { value: 0 } })
    target = new WebGLRenderTarget(768, 768)
    const px = new Uint8Array(4)
    let best = Infinity
    // The first round only wakes the chip up.
    for (let i = 0; i < 5; i++) {
      const t = performance.now()
      work.uniforms.k.value = i
      work.draw(renderer, target)
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, px)
      if (i) best = Math.min(best, performance.now() - t)
    }
    return best
  } catch {
    return Infinity
  } finally {
    renderer.setRenderTarget(null)
    work?.dispose()
    target?.dispose()
  }
}

/** The graphics level for this device: the visitor's own choice, or what a quick test suggests. */
export function pickLevel(renderer) {
  const saved = savedLevel()
  if (saved) return saved
  if (lowPowerNow()) return "low"
  const ms = measure(renderer)
  return ms < SPLIT[0] ? "high" : ms < SPLIT[1] ? "medium" : "low"
}
const SPLIT = [9, 45]
