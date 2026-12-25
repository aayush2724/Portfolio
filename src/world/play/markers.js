import { AdditiveBlending, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Color, Vector3 } from "three"
import Build, { built } from "../gfx/build"
import { G, unlit } from "../gfx/shared"
import { LIGHT } from "../city/places"

const m = new Matrix4(), size = new Vector3(), tint = new Color()
export const HIDDEN = "uniform sampler2D tDepth; uniform vec2 clip; float roomAt(vec2 q){ return clip.x*clip.y/(clip.y-textureLod(tDepth,q,0.).r*(clip.y-clip.x)); }"
const LIGHTS = { transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, fog: false }

/** Things that show the way: rings of light where you can stop, stars to collect, gates of a race. */
export default class Markers {
  constructor(engine, places, stars) {
    this.places = places
    this.stars = stars
    const { tDepth, clip } = engine.pipeline.shared, uniforms = { tDepth, clip }
    const tube = new CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, 0.5, 0)
    this.look = new InstancedBufferAttribute(new Float32Array(places.length * 4), 4)
    tube.setAttribute("aLook", this.look)
    this.rings = new InstancedMesh(tube, unlit({
      name: "ring", ...LIGHTS, uniforms, vary: "varying float vH,vA,vZ; varying vec3 vC;", vertHead: "attribute vec4 aLook;",
      vertex: "vH=p.y; vA=atan(p.z,p.x); vC=aLook.rgb*aLook.w; wp=world*vec4(p,1.); vZ=-(viewMatrix*wp).z;", head: HIDDEN,
      fragment: "float gap=roomAt(gl_FragCoord.xy/uRes)-vZ; if(gap<0.) discard; float wave=.75+.25*sin(vA*3.+uTime*1.6); float a=pow(1.-vH,2.6)*.55*wave+exp(-vH*38.)*1.9+smoothstep(.02,.0,abs(vH-fract(uTime*.22)))*.25*(1.-vH); c=vC*a*smoothstep(0.,.5,gap)*(1.2+1.4*uNight); alpha=1.;",
    }), places.length)
    this.rings.frustumCulled = this.rings.matrixAutoUpdate = false
    places.forEach((p, i) => this.rings.setMatrixAt(i, m.makeScale(p.big ? 3.2 : 2.3, p.big ? 1.5 : 0.8, p.big ? 3.2 : 2.3).setPosition(p.x, 0.02, p.z)))
    engine.fx.add(this.rings)

    // A tall shaft of light over the place you picked on the map.
    this.beam = new Mesh(new CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), unlit({ name: "beam", ...LIGHTS, uniforms: { ...uniforms, uTint: { value: new Color("#ffd23c") } }, vary: "varying float vH,vZ; varying vec3 vN;", vertex: "vH=p.y; vN=normalize(vec3(p.x,0.,p.z)); wp=world*vec4(p,1.); vZ=-(viewMatrix*wp).z;", head: `${HIDDEN} uniform vec3 uTint;`, fragment: "if(roomAt(gl_FragCoord.xy/uRes)<vZ) discard; float edge=pow(abs(dot(normalize(vec3(V.x,0.,V.z)),vN)),2.); c=uTint*edge*pow(1.-vH,1.4)*(.5+.5*uNight)*smoothstep(4.,30.,vZ); alpha=1.;" }))
    this.beam.frustumCulled = this.beam.matrixAutoUpdate = this.beam.visible = false
    engine.fx.add(this.beam)

    const b = new Build().paint("#ffb400", { rough: 0.22, metal: 1, glow: 0.58 }), outline = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 0.27 : 0.6; return [Math.sin(a) * r, Math.cos(a) * r] })
    // Two shallow pyramids back to back, so every facet catches the light differently.
    outline.forEach((p, i) => { const q = outline[(i + 1) % 10]; for (const s of [1, -1]) b.quad([0, 0, 0.17 * s], ...(s > 0 ? [[q[0], q[1], 0], [p[0], p[1], 0]] : [[p[0], p[1], 0], [q[0], q[1], 0]]), [0, 0.0001, 0.17 * s]) })
    this.gold = new InstancedMesh(b.geometry(), built({ side: DoubleSide }), stars.length)
    this.gold.frustumCulled = this.gold.matrixAutoUpdate = false
    engine.scene.add(this.gold)
    this.twin = engine.shadows.cast(this.gold, { rings: 1 })

    // The lighthouse sweeps the bay at night.
    const cone = new CylinderGeometry(6, 0.6, 190, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0, 95)
    this.sweep = new Mesh(cone, unlit({ name: "sweep", ...LIGHTS, uniforms, vary: "varying float vD,vZ; varying vec3 vN;", vertex: "vD=p.z/190.; vN=normalize(mat3(world)*normal); wp=world*vec4(p,1.); vZ=-(viewMatrix*wp).z;", head: HIDDEN, fragment: "if(roomAt(gl_FragCoord.xy/uRes)<vZ) discard; c=vec3(1.,.92,.72)*pow(abs(dot(V,vN)),3.)*pow(1.-vD,1.8)*smoothstep(10.,90.,vZ)*.15*uNight; alpha=1.;" }))
    this.sweep.frustumCulled = this.sweep.matrixAutoUpdate = false
    engine.fx.add(this.sweep)
  }

  /** `done` is a set of found ids, `goal` a place picked on the map, `glow` adds a halo. */
  update(time, eye, done, goal, glow, show = true) {
    const { rings, look, gold, sweep, beam } = this, night = G.uNight.value
    rings.visible = show
    this.places.forEach((p, i) => {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z), k = Math.max(0, Math.min(1, ((p.big ? 420 : 110) - d) / 40)) * Math.max(0, Math.min(1, (d - 2.5) / 5)) // gone once you are inside
      tint.set(done.has(p.name) ? "#4dffb0" : p.color)
      look.array.set([tint.r * 1.6, tint.g * 1.6, tint.b * 1.6, k], i * 4)
    })
    look.needsUpdate = true
    this.stars.forEach((s, i) => {
      if (done.has(i)) return gold.setMatrixAt(i, m.makeScale(0, 0, 0))
      const y = s.y + 1.25 + Math.sin(time * 2 + i) * 0.12
      gold.setMatrixAt(i, m.makeRotationY(time * 1.8 + i).scale(size.setScalar(0.95)).setPosition(s.x, y, s.z))
      if (show && Math.abs(s.x - eye.x) + Math.abs(s.z - eye.z) < 380) glow(s.x, y, s.z, 1.5, 0.95, 0.2, 1.5)
    })
    gold.visible = this.twin.visible = show
    gold.instanceMatrix.needsUpdate = true
    beam.visible = show && !!goal
    if (goal) beam.matrixWorld.makeScale(1.1, 90, 1.1).setPosition(goal.x, 0, goal.z)
    sweep.visible = night > 0.05
    if (sweep.visible) {
      sweep.matrixWorld.makeRotationY(time * 0.55).setPosition(LIGHT.x, LIGHT.y, LIGHT.z)
      const facing = Math.sin(time * 0.55) * (eye.x - LIGHT.x) + Math.cos(time * 0.55) * (eye.z - LIGHT.z), d = Math.hypot(eye.x - LIGHT.x, eye.z - LIGHT.z)
      const on = Math.pow(Math.max(0, facing / (d + 1)), 60) * night
      glow(LIGHT.x, LIGHT.y, LIGHT.z, 4 + 40 * on, 3.6 + 36 * on, 2.6 + 26 * on, 2.6 + 5 * on)
    }
  }
}
