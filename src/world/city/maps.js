import { AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, FloatType, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, RedFormat, RGBAFormat, Scene, ShaderMaterial } from "three"
import { G } from "../gfx/shared"
import { buffer, pass } from "../gfx/pass"

export const MAP = { x: -900, z: -1000, size: 1600 } // the square seen from above that both maps cover

/** Paints how much sky every street sees and how tall its surroundings are, from the building footprints. */
export function openSky(renderer, solids) {
  const n = 512, k = n / MAP.size, height = new Float32Array(n * n)
  for (const { poly, y1 } of solids) {
    const xs = poly.map((p) => (p[0] - MAP.x) * k), zs = poly.map((p) => (p[1] - MAP.z) * k)
    for (let z = Math.max(0, Math.round(Math.min(...zs))); z < Math.min(n, Math.round(Math.max(...zs))); z++)
      for (let x = Math.max(0, Math.round(Math.min(...xs))); x < Math.min(n, Math.round(Math.max(...xs))); x++) height[z * n + x] = Math.max(height[z * n + x], y1)
  }
  const map = new DataTexture(height, n, n, RedFormat, FloatType)
  map.needsUpdate = true
  const trace = pass(`uniform sampler2D t; const float M=${(1 / MAP.size).toFixed(8)};
float H(vec2 q){ ivec2 i=ivec2(q*${n}.); return any(lessThan(i,ivec2(0)))||any(greaterThanEqual(i,ivec2(${n})))?0.:texelFetch(t,i,0).r; }
void main(){ float s=0.,h=0.; for(int i=0;i<24;i++){ float a=float(i)*.2618; vec2 d=vec2(cos(a),sin(a)); float m=0.,r=3.; for(int k=0;k<16;k++){ float y=H(uv+d*r*M); m=max(m,y/r); if(r<45.) h=max(h,y*(1.-r/60.)); r*=1.27; } float e=m/sqrt(1.+m*m); s+=1.-e*e; }
 gl_FragColor=vec4(s/24.,clamp(h/200.,0.,1.),0.,1.); }`, { t: { value: map } })
  const target = buffer(n, n)
  trace.draw(renderer, target)
  trace.dispose()
  map.dispose()
  G.uOpen.value = target.texture
  G.uMap.value.set(MAP.x, MAP.z, 1 / MAP.size, 1 / MAP.size)
  return target
}

/**
 * Adds up every lamp, sign and shop window as seen from above, so thousands of lights cost one texture read.
 * Each lamp is { x, z, r, color: [r, g, b], dx, dz } where dx, dz push the pool of light sideways.
 */
export function lampLight(renderer, lamps) {
  const n = 1024, target = buffer(n, n, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter })
  const pos = new Float32Array(lamps.length * 12), at = new Float32Array(lamps.length * 8), tint = new Float32Array(lamps.length * 12), index = []
  lamps.forEach(({ x, z, r, color, dx = 0, dz = 0 }, i) => {
    ;[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => {
      pos.set([x + dx + u * r, 0, z + dz + v * r], i * 12 + k * 3)
      at.set([u, v], i * 8 + k * 2)
      tint.set(color, i * 12 + k * 3)
    })
    index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2)
  })
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(pos, 3))
  g.setAttribute("at", new BufferAttribute(at, 2))
  g.setAttribute("tint", new BufferAttribute(tint, 3))
  g.setIndex(index)
  const m = new ShaderMaterial({
    blending: AdditiveBlending, depthTest: false, depthWrite: false, side: 2,
    vertexShader: `attribute vec2 at; attribute vec3 tint; varying vec2 q; varying vec3 c; void main(){ q=at; c=tint; vec2 p=(position.xz-vec2(${MAP.x}.,${MAP.z}.))/${MAP.size}.; gl_Position=vec4(p*2.-1.,0.,1.); }`,
    fragmentShader: "varying vec2 q; varying vec3 c; void main(){ float d=dot(q,q); if(d>1.) discard; float f=1.-d; gl_FragColor=vec4(c*f*f/(1.+d*5.),1.); }",
  })
  const scene = new Scene(), mesh = new Mesh(g, m)
  mesh.frustumCulled = false
  scene.add(mesh)
  renderer.setRenderTarget(target)
  renderer.setClearColor(0, 0)
  renderer.clear()
  renderer.render(scene, new OrthographicCamera())
  g.dispose()
  m.dispose()
  G.uLamp.value = target.texture
  return target
}
