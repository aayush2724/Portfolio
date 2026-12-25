import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, PerspectiveCamera, Vector3, WebGLCubeRenderTarget } from "three"
import { G } from "./shared"

const LOOK = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]]
const spot = new Vector3()

/** Photographs the street around the player's car, one side per frame, so its paint and glass mirror the real place. */
export default class Probe {
  /** With `plain` it sees only walls, ground and sky, which weak phones can afford. */
  constructor(renderer, scene, plain) {
    const size = plain ? 64 : 128
    this.renderer = renderer
    this.scene = scene
    this.target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true })
    this.camera = new PerspectiveCamera(90, 1, 0.4, plain ? 200 : 420)
    this.camera.layers.set(plain ? 3 : 1) // only what is worth mirroring
    this.camera.layers.enable(2) // and the ground, which flat mirrors leave out
    this.side = 0
    this.at = new Vector3()
  }

  /** `at` is the middle of the car. With `all`, every side is taken at once. */
  update(at, all) {
    const { renderer, camera, target } = this
    this.at.copy(at)
    G.uCube.value = null
    const ready = G.uCubeAt.value.w, mirror = G.uReflectOn.value
    G.uCubeAt.value.w = 0
    G.uLite.value = 1
    G.uReflectOn.value = 0
    for (let i = 0; i < (all ? 6 : 1); i++) {
      const [x, y, z, a, b, c] = LOOK[this.side]
      camera.position.copy(at)
      camera.up.set(a, b, c)
      camera.lookAt(spot.set(at.x + x, at.y + y, at.z + z))
      renderer.setRenderTarget(target, this.side)
      renderer.clear()
      renderer.render(this.scene, camera)
      this.side = (this.side + 1) % 6
    }
    G.uLite.value = 0
    G.uReflectOn.value = mirror
    G.uCube.value = target.texture
    G.uCubeAt.value.set(at.x, at.y, at.z, all ? 1 : ready)
  }

  dispose() {
    this.target.dispose()
  }
}
