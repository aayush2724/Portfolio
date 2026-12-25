import { AdditiveBlending, BoxGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Vector3 } from "three"
import { material, unlit } from "../gfx/shared"
import { HIDDEN } from "./markers"
import { boards, fence } from "./race"

// What a race puts on the road: arrow boards round the bends, a lit gate at every checkpoint and a banner over the line.

const MOST = 260
/** What each box is: a striped barrier, running arrows, a chequered banner, a bar of light or a steel post. */
const STRIPES = 0, ARROWS = 1, FLAG = 2, LIGHT = 3, POST = 4
const m = new Matrix4(), size = new Vector3()

export default class Gates {
  constructor(engine) {
    const box = new BoxGeometry(1, 1, 1)
    this.led = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage)
    box.setAttribute("aLed", this.led)
    this.things = new InstancedMesh(box, material({
      name: "led",
      vary: "varying vec3 vQ,vM; flat varying vec4 vLed;", vertHead: "attribute vec4 aLed;", vertex: "vQ=p; vM=n; vLed=aLed;",
      fragment: /* glsl */ `
vec2 q=vQ.xy*vLed.zw; float power=5.+9.*uNight; s.alb=vec3(.022,.024,.028); s.rough=.38;
if(vLed.x<.5){ s.alb=mix(vec3(.62,.6,.56),vec3(.5,.05,.03),step(.5,fract(q.x/.86+.25))); s.rough=.55; }
else if(vLed.x>3.5){ s.alb=vec3(.09); s.metal=.7; }
else if(vLed.x>2.5) s.emit=vec3(.09,.62,1.)*power*vLed.y;
else if(abs(vM.z)>.5){
  // One lamp every seven centimetres; from afar they melt into an even glow.
  vec2 g=q/.07; float fine=1.-smoothstep(.25,.7,max(fwidth(g.x),fwidth(g.y))),lamp=mix(.4,smoothstep(.48,.3,length(fract(g)-.5)),fine); vec2 at=mix(q,(floor(g)+.5)*.07,fine);
  float rim=step(abs(at.x),vLed.z*.5-.09)*step(abs(at.y),vLed.w*.5-.09);
  if(vLed.x<1.5){ float soft=fwidth(q.x)*1.6+.01,k=fract((at.x*vLed.y+abs(at.y)*1.15)/.86-uTime*1.15); s.emit=vec3(.09,.62,1.)*lamp*rim*smoothstep(.42-soft,.42+soft,k)*power*step(0.,vM.z); }
  else s.emit=vec3(1.,.96,.88)*lamp*rim*mod(floor(at.x/.34)+floor(at.y/.34+.5),2.)*power*.6;
}`,
    }), MOST)
    this.things.instanceMatrix.setUsage(DynamicDrawUsage)
    this.things.frustumCulled = this.things.matrixAutoUpdate = false
    this.things.layers.enable(1) // seen in wet roads and in the paint of the cars
    engine.scene.add(this.things)
    this.twin = engine.shadows.cast(this.things, { rings: 2 })

    const sheet = new PlaneGeometry(1, 1).translate(0, 0.5, 0), { tDepth, clip } = engine.pipeline.shared
    this.bright = new InstancedBufferAttribute(new Float32Array(2 * 4), 4).setUsage(DynamicDrawUsage)
    sheet.setAttribute("aLook", this.bright)
    this.sheets = new InstancedMesh(sheet, unlit({
      name: "gate", transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, fog: false, uniforms: { tDepth, clip },
      vary: "varying vec2 vQ; varying float vZ; flat varying vec4 vLook;", vertHead: "attribute vec4 aLook;",
      vertex: "vQ=p.xy; vLook=aLook; wp=world*vec4(p,1.); vZ=-(viewMatrix*wp).z;", head: HIDDEN,
      fragment: "float gap=roomAt(gl_FragCoord.xy/uRes)-vZ; if(gap<0.) discard; float y=vQ.y,side=1.-abs(vQ.x)*2.,rise=fract(y*2.2-abs(vQ.x)*1.1-uTime*.55); float a=pow(1.-y,2.)*.1+exp(-y*30.)*.5+exp(-side*26.)*(1.-y)*.5+smoothstep(.1,.0,abs(rise-.5))*.12*(1.-y)*(1.-y); c=vLook.rgb*a*smoothstep(0.,.6,gap)*(1.1+1.5*uNight)*smoothstep(1.,7.,vZ); alpha=1.;",
    }), 2)
    this.sheets.instanceMatrix.setUsage(DynamicDrawUsage)
    this.sheets.frustumCulled = this.sheets.matrixAutoUpdate = false
    engine.fx.add(this.sheets)
    this.show(null)
  }

  /** One box: its middle, its turn and its size; `kind` and `look` say what is on it. */
  box(kind, look, x, y, z, turn, w, h, d) {
    const i = this.count++
    this.things.setMatrixAt(i, m.makeRotationY(turn).scale(size.set(w, h, d)).setPosition(x, y, z))
    this.led.array.set([kind, look, w, h], i * 4)
  }

  /** Lays a course out on the road, or clears the road again. */
  show(course) {
    if (this.course) fence(this.course, false)
    this.course = course
    this.count = 0
    this.next = -1
    this.things.visible = this.twin.visible = this.sheets.visible = !!course
    if (!course) return
    fence(course, true)
    for (const { x, y, z, turn, way } of boards(course)) {
      this.box(STRIPES, 0, x, y + 0.2, z, turn, 2.6, 0.5, 0.5)
      this.box(ARROWS, way, x, y + 0.95, z, turn, 2.6, 0.96, 0.12)
    }
    // A banner over the start, and one over the finish of a course that ends somewhere else.
    for (const run of course.tail ? [0, course.total] : [0]) {
      const p = course.at(run), wide = course.half + 0.3, c = Math.cos(p.angle), s = Math.sin(p.angle)
      this.box(FLAG, 0, p.x, p.y + 5.9, p.z, p.angle, wide * 2, 1.36, 0.2)
      for (const side of [-1, 1]) this.box(POST, 0, p.x + c * wide * side, p.y + 3, p.z - s * wide * side, p.angle, 0.24, 7.4, 0.24)
    }
    this.still = this.count
  }

  /** Lights the next checkpoint, and the one after it more faintly. */
  update({ course, me }) {
    if (this.next === me.next) return
    this.next = me.next
    this.count = this.still
    for (let i = 0; i < 2; i++) {
      const gate = course.gates[me.next + i], last = me.next + i === course.gates.length - 1, power = gate ? (i ? 0.3 : 1) : 0
      if (gate) for (const side of [-1, 1]) this.box(LIGHT, power, gate.x + Math.cos(gate.angle) * course.half * side, gate.y + 1.7, gate.z - Math.sin(gate.angle) * course.half * side, gate.angle, 0.1, 3.4, 0.1)
      this.sheets.setMatrixAt(i, gate ? m.makeRotationY(gate.angle).scale(size.set(course.half * 2, 3.4, 1)).setPosition(gate.x, gate.y + 0.02, gate.z) : m.makeScale(0, 0, 0))
      this.bright.array.set(last ? [1.5 * power, 1.4 * power, 1.2 * power, 0] : [0.2 * power, 1.1 * power, 1.7 * power, 0], i * 4)
    }
    this.things.count = this.count
    for (const a of [this.things.instanceMatrix, this.led, this.sheets.instanceMatrix, this.bright]) a.needsUpdate = true
  }
}
