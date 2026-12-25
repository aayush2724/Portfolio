import { Matrix4, PerspectiveCamera, Plane, Vector3, Vector4 } from "three"
import { G, black } from "./shared"
import { buffer, pass } from "./pass"

const flip = new Matrix4().makeScale(1, -1, 1), plane = new Plane(), clip = new Vector4(), q = new Vector4()

/** Draws the street upside down into a small picture, which wet tarmac and the sea then read as their reflection. */
export default class Mirror {
  constructor(renderer, scene, share) {
    this.renderer = renderer
    this.scene = scene
    this.share = share
    this.camera = new PerspectiveCamera()
    this.camera.matrixAutoUpdate = this.camera.matrixWorldAutoUpdate = false
    this.camera.layers.set(1)
    // Wet tar smears lights downwards, so the picture is stretched before it is used.
    this.smear = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec2 q=vec2(uv.x,1.-uv.y); vec3 s=vec3(0.); float w=0.; for(int i=-4;i<5;i++){ float k=float(i),g=exp(-k*k*.11); s+=min(textureLod(t,q+vec2(0.,k*2.2)*px,0.).rgb,vec3(40.))*g; w+=g; } for(int i=-1;i<2;i+=2){ s+=min(textureLod(t,q+vec2(float(i)*1.4,0.)*px,0.).rgb,vec3(40.)); w+=1.; } gl_FragColor=vec4(s/w,1.); }`, { t: { value: null }, px: { value: { x: 0, y: 0 } } })
  }

  setSize(w, h) {
    const x = Math.max(2, Math.round(w * this.share)), y = Math.max(2, Math.round(h * this.share))
    if (this.raw?.width === x && this.raw.height === y) return
    this.raw?.dispose()
    this.out?.dispose()
    this.raw = buffer(x, y, { depthBuffer: true })
    this.out = buffer(x, y)
    this.smear.uniforms.px.value = { x: 1 / x, y: 1 / y }
    this.off() // until the next picture is drawn
  }

  /** `level` is the height of the reflecting surface. */
  update(camera, level = 0) {
    const { renderer, camera: c } = this
    // Reflecting the world is the same as looking at it with a camera flipped through the ground.
    c.matrixWorld.makeTranslation(0, 2 * level, 0).multiply(flip).multiply(camera.matrixWorld).multiply(flip)
    c.matrixWorldInverse.copy(c.matrixWorld).invert()
    c.projectionMatrix.copy(camera.projectionMatrix)
    // Cut away everything below the surface, or it would show up in the mirror.
    plane.setFromNormalAndCoplanarPoint(new Vector3(0, 1, 0), new Vector3(0, level - 0.02, 0)).applyMatrix4(c.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const e = c.projectionMatrix.elements
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    clip.multiplyScalar(2 / clip.dot(q))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = clip.z + 1
    e[14] = clip.w
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    G.uReflect.value = black
    G.uReflectOn.value = 0
    G.uLite.value = 1
    renderer.setRenderTarget(this.raw)
    renderer.clear()
    renderer.render(this.scene, c)
    G.uLite.value = 0
    this.smear.uniforms.t.value = this.raw.texture
    this.smear.draw(renderer, this.out)
    G.uReflect.value = this.out.texture
    G.uReflectOn.value = 1
    G.uReflectY.value = level
    G.uReflectM.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  }

  off() {
    G.uReflectOn.value = 0
    G.uReflect.value = black
  }

  dispose() {
    this.raw?.dispose()
    this.out?.dispose()
    this.smear.dispose()
  }
}
