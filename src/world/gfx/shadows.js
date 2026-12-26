import { InstancedMesh, Matrix4, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector3 } from "three"
import { G, shadowTarget } from "./shared"

/** Writes depth only. `vertex` may bend `p` the same way the visible material does; `cut` drops see-through pixels. */
export const depthMaterial = ({ vary = "", vertHead = "", vertex = "", head = "", cut = "", uniforms = {}, ...options } = {}) =>
  new ShaderMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1.6,
    polygonOffsetUnits: 3,
    uniforms: { ...G, ...uniforms },
    vertexShader: `uniform float uTime; ${vary}\n${vertHead}
void main(){ vec3 p=position,n=normal; mat4 world=modelMatrix;
#ifdef USE_INSTANCING
world=modelMatrix*instanceMatrix;
#endif
${vertex}
gl_Position=projectionMatrix*viewMatrix*world*vec4(p,1.); }`,
    fragmentShader: `${vary}\n${head}\nvoid main(){ ${cut} gl_FragColor=vec4(1.); }`,
    ...options,
  })

// Two of the same: three re-checks a shader each time it goes from single to repeated meshes.
const solid = depthMaterial(), many = depthMaterial()
const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
const at = new Vector3(), right = new Vector3(), up = new Vector3(), centre = new Vector3()

/** Sun shadows in three rings: sharp around the car, softer and rarer further out. */
export default class Shadows {
  constructor(renderer, { size = 1024, reach = [15, 62, 330], light = false } = {}) {
    this.renderer = renderer
    this.scene = new Scene()
    this.scene.matrixWorldAutoUpdate = false
    this.rings = reach.map((radius, i) => {
      const camera = new OrthographicCamera(-radius, radius, radius, -radius, 0, radius * 2 + 900)
      camera.layers.enable(i + 1)
      camera.matrixWorldAutoUpdate = false
      const target = shadowTarget(size)
      G[`uSh${i}`].value = target.depthTexture
      return { camera, target, radius, every: (light ? [1, 4, 16] : [1, 2, 9])[i], at: new Vector3(1e9, 0, 0), sun: new Vector3() }
    })
    G.uShBias.value.fromArray(reach.map((r) => (r * 2.6) / size))
    this.frame = 0
  }

  /**
   * Lets a mesh block the sun. The twin shares its shape and place, so nothing is stored twice. `rings` limits how
   * far out it counts. Of repeated meshes that know how many are `close`, the inner rings draw only those.
   */
  cast(mesh, { material = mesh.isInstancedMesh ? many : solid, rings = 3 } = {}) {
    const twin = mesh.isInstancedMesh ? new InstancedMesh(mesh.geometry, material, 0) : new Mesh(mesh.geometry, material)
    if (mesh.isInstancedMesh) {
      twin.instanceMatrix = mesh.instanceMatrix
      Object.defineProperty(twin, "count", { get: () => (this.ring < 2 ? mesh.userData.close ?? mesh.count : mesh.count), set() {} })
      twin.boundingSphere = mesh.boundingSphere
    }
    twin.matrixAutoUpdate = twin.matrixWorldAutoUpdate = false
    twin.matrixWorld = mesh.matrixWorld
    twin.frustumCulled = mesh.frustumCulled
    if (rings < 3) {
      twin.layers.disableAll()
      for (let i = 0; i < rings; i++) twin.layers.enable(i + 1)
    }
    this.scene.add(twin)
    return twin
  }

  update(focus, ahead, all = false) {
    const { renderer, frame } = this
    const sun = G.uSun.value
    right.set(sun.z, 0, -sun.x).normalize()
    up.crossVectors(sun, right)
    this.rings.forEach((ring, i) => {
      const { camera, target, radius } = ring
      centre.copy(focus).addScaledVector(ahead, radius * 0.62)
      if (!all && frame % ring.every !== (i === 2 ? 1 : 0) && ring.at.distanceToSquared(centre) < (radius * 0.2) ** 2) return
      ring.at.copy(centre)
      this.ring = i
      // Move in whole texels, or the shadow edges crawl while driving.
      const texel = (radius * 2) / target.width
      const x = Math.round(centre.dot(right) / texel) * texel, y = Math.round(centre.dot(up) / texel) * texel
      at.copy(right).multiplyScalar(x).addScaledVector(up, y).addScaledVector(sun, centre.dot(sun) + radius + 600)
      camera.matrixWorld.makeBasis(right, up, sun).setPosition(at)
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
      renderer.setRenderTarget(target)
      renderer.clearDepth()
      renderer.render(this.scene, camera)
      G.uShM.value[i].multiplyMatrices(BIAS, camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    })
    this.frame++
  }

  dispose() {
    this.rings.forEach(({ target }) => (target.depthTexture.dispose(), target.dispose()))
  }
}
