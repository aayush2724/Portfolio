import { MathUtils, PerspectiveCamera, Scene, Vector3 } from "three"
import { G } from "./gfx/shared"
import Sky from "./gfx/sky"
import Shadows from "./gfx/shadows"
import Pipeline from "./gfx/pipeline"
import { paintSurfaces } from "./gfx/surfaces"

/** Settings per level of graphics power. `most` limits the size of the picture, `scale` is the starting fraction of each dimension, ceiling the limit after sustained smooth frames, `cell` how finely the player's car is made. */
export const TIERS = {
  high: { most: 2.3e6, scale: 1, ceiling: 1, shadows: 2048, reach: [16, 70, 380], clouds: 1536, cell: 0.026, sharp: 8, ao: true, rays: true, blur: true, reflect: 0.5, texture: 1024 },
  medium: { most: 1.15e6, scale: 0.75, ceiling: 1, shadows: 1024, reach: [15, 62, 330], clouds: 1024, cell: 0.026, sharp: 4, ao: true, rays: true, blur: true, reflect: 0.34, texture: 512 },
  low: { most: 921600, scale: 0.55, ceiling: 0.75, shadows: 768, reach: [16, 80, 260], clouds: 512, cell: 0.04, sharp: 2, ao: false, rays: false, blur: false, reflect: 0, texture: 512 },
}
const ahead = new Vector3(), spot = new Vector3()

export default class Engine {
  constructor(renderer, tier = "high") {
    this.renderer = renderer
    this.gl = renderer.getContext()
    this.tier = TIERS[tier]
    this.cityDetail = tier !== "low"
    renderer.autoClear = false
    renderer.info.autoReset = false
    renderer.debug.checkShaderErrors = !!import.meta.env?.DEV // checking makes the page wait for the graphics driver
    this.scene = new Scene() // solid things
    this.fx = new Scene() // glows, smoke and glass, drawn after the shading passes
    // Whoever moves a thing writes its matrixWorld. Three would otherwise walk hundreds of still objects every frame.
    this.scene.matrixWorldAutoUpdate = this.fx.matrixWorldAutoUpdate = false
    this.camera = new PerspectiveCamera(60, 1, 0.12, 5200)
    this.pipeline = new Pipeline(renderer, tier !== "high")
    Object.assign(this.pipeline.options, { ao: this.tier.ao, rays: this.tier.rays, blur: this.tier.blur })
    this.shadows = new Shadows(renderer, { size: this.tier.shadows, reach: this.tier.reach, light: tier === "low" })
    this.focus = new Vector3()
    this.light = 1
    this.before = [] // extra pictures some materials need, such as mirrors
  }

  async load() {
    this.freeSurfaces = await paintSurfaces(this.renderer, { size: this.tier.texture, sharp: this.tier.sharp })
    this.sky = new Sky(this.renderer, { clouds: this.tier.clouds })
    this.scene.add(this.sky.dome)
  }

  setSize(width, height, scale = this.tier.scale) {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.pipeline.setSize(width, height, scale)
  }

  setTime(hour, jump) {
    this.sky.setTime(hour)
    if (jump) {
      this.sky.settle()
      this.expose(1)
      this.shadows.frame = 0
      this.allShadows = true
      this.pipeline.fresh = true
    }
  }

  /** Eyes adjust: bright noon and dark streets both end up readable. */
  expose(k) {
    const sun = G.uSunCol.value, y = Math.max(G.uSun.value.y, 0)
    const light = this.sky.ambient + (sun.r * 0.21 + sun.g * 0.72 + sun.b * 0.07) * (0.25 + 0.45 * y) + 1.25 * G.uNight.value
    this.light = MathUtils.lerp(this.light, light, k)
    this.pipeline.exposure = 5.2 / Math.pow(this.light, 0.86)
  }

  render(dt, note) {
    const { renderer, pipeline, camera, scene, gl } = this
    // Handing over each part as soon as it is ready keeps the graphics chip busy while the next one is prepared.
    const mark = (name) => { gl.flush(); note?.(name) }
    renderer.info.reset()
    G.uTime.value += dt
    G.uFrame.value = (G.uFrame.value + 1) % 4096
    camera.updateMatrixWorld()
    camera.getWorldDirection(ahead)
    mark("sky")
    if (G.uFrame.value % (this.cityDetail ? 2 : 4) === 1 || this.tier.clouds > 1024) this.sky.update()
    this.expose(1 - Math.exp(-dt * 1.6))
    mark("shadows")
    this.shadows.update(this.focus, ahead, this.allShadows)
    this.allShadows = false
    this.before.forEach((draw) => draw(mark))
    mark("scene")
    pipeline.jitter(camera)
    renderer.setRenderTarget(pipeline.scene)
    renderer.clear(true, true, false)
    renderer.render(scene, camera)
    pipeline.shade(mark)
    mark("fx")
    renderer.setRenderTarget(pipeline.lit)
    renderer.render(this.fx, camera)
    pipeline.finish(camera, this.sunSpot(), mark, dt)
  }

  /** Where the sun sits on screen, for light shafts. */
  sunSpot() {
    const { camera } = this
    if (G.uNight.value > 0.9) return null
    spot.copy(this.sky.sun)
    const facing = spot.dot(ahead)
    if (facing < 0.1) return null
    spot.multiplyScalar(1000).add(camera.position).project(camera)
    const off = Math.max(Math.abs(spot.x), Math.abs(spot.y))
    const strength = MathUtils.smoothstep(facing, 0.1, 0.6) * (1 - MathUtils.smoothstep(off, 1, 1.7)) * MathUtils.smoothstep(this.sky.sun.y, -0.02, 0.05)
    return spot.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5, strength * 0.55)
  }

  dispose() {
    this.freeSurfaces?.()
    this.sky?.dispose()
    this.shadows.dispose()
    this.pipeline.dispose()
    for (const scene of [this.scene, this.fx])
      scene.traverse((o) => {
        o.geometry?.dispose()
        ;[o.material].flat().forEach((m) => m?.dispose?.())
      })
  }
}
