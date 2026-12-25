import { BufferAttribute, BufferGeometry, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, Scene, ShaderMaterial, WebGLRenderTarget } from "three"

const triangle = new BufferGeometry()
triangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
const scene = new Scene()
const mesh = new Mesh(triangle)
mesh.frustumCulled = false
scene.add(mesh)

/** One full-screen shader. `uv` runs 0..1 across the target. */
export function pass(fragment, uniforms = {}, options = {}) {
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
    uniforms,
    vertexShader: "varying vec2 uv_; void main(){ uv_=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: `precision highp float; precision highp sampler3D; varying vec2 uv_;\n#define uv uv_\n${fragment}`,
    ...options,
  })
  return {
    uniforms,
    material,
    draw(renderer, target, layer) {
      mesh.material = material
      renderer.setRenderTarget(target, layer)
      renderer.render(scene, camera)
    },
    dispose: () => material.dispose(),
  }
}

/** Starts compiling several shaders at once and resolves when the graphics driver is done with all of them. */
export function warm(renderer, passes) {
  const group = new Scene()
  passes.forEach((p) => group.add(new Mesh(triangle, p.material)))
  return renderer.compileAsync(group, camera)
}

/** An HDR image to draw into. */
export const buffer = (w, h, options = {}) =>
  new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false, ...options })
