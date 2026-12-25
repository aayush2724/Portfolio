import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, Euler, Vector3 } from "three"
import { G, unlit } from "../gfx/shared"
import { SEA } from "../city/land"
import { beacons } from "./lamps"
import { groundAt } from "./solids"

const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0])
const rand = (a, b) => a + Math.random() * (b - a)

/** Many flat pictures with their own data. `layout` names each attribute and how many numbers it holds. */
class Swarm {
  constructor(engine, count, layout, material, scene = engine.fx) {
    const g = new InstancedBufferGeometry()
    g.setAttribute("position", new BufferAttribute(QUAD, 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    this.data = Object.entries(layout).map(([name, size]) => {
      const a = new InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    })
    this.most = count
    this.mesh = new Mesh(g, material)
    this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false
    scene.add(this.mesh)
  }

  flush(count) {
    this.mesh.geometry.instanceCount = count
    this.mesh.visible = count > 0
    if (count) for (const a of this.data) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true }
  }
}

const FACE = "vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);"
const DEPTH = "uniform sampler2D tDepth; uniform vec2 clip,uRes; float depthAt(vec2 q){ return clip.x*clip.y/(clip.y-textureLod(tDepth,q,0.).r*(clip.y-clip.x)); }"
const CLEAR = { transparent: true, depthTest: false, depthWrite: false }

export default class Effects {
  constructor(engine, city) {
    this.engine = engine
    this.city = city
    const { tDepth, clip } = engine.pipeline.shared, uniforms = { tDepth, clip }

    // Halos round lamps. Whether the lamp itself is hidden decides for the whole halo, so none is cut in half.
    this.halos = new Swarm(engine, 700, { aAt: 4, aTint: 3 }, unlit({
      name: "halo", ...CLEAR, blending: AdditiveBlending, uniforms, fog: false,
      vary: "varying vec2 vU; varying vec3 vC;",
      vertHead: `attribute vec4 aAt; attribute vec3 aTint; ${DEPTH}`,
      vertex: `${FACE} vec4 c=viewMatrix*vec4(aAt.xyz,1.); float z=-c.z; vec4 s=projectionMatrix*c; vec2 q=s.xy/s.w*.5+.5; float seen=0.; for(int i=0;i<5;i++){ vec2 o=i==0?vec2(0.):vec2(i<3?1.:-1.,i%2==0?1.:-1.)*3./uRes; seen+=step(z-.6-z*.01,depthAt(clamp(q+o,0.,1.))); }
 float r=aAt.w*(.5+z*.0085)*step(.3,z); vU=p.xy; vC=aTint*seen*.2*smoothstep(420.,120.,z); wp=vec4(aAt.xyz+(right*p.x+up*p.y)*r*step(.01,seen),1.);`,
      fragment: "float d=length(vU); if(d>1.) discard; float a=exp(-d*d*26.)*1.6+exp(-d*6.)*.32+exp(-abs(vU.y)*34.-abs(vU.x)*3.2)*.16; c=vC*a*smoothstep(1.,.6,d); alpha=1.;",
    }))
    this.halo = 0

    // Lamps too far away for a halo of their own still twinkle: that is what a city looks like from a hill.
    this.far = new Swarm(engine, beacons.length, { aAt: 3, aTint: 3 }, unlit({
      name: "far", ...CLEAR, blending: AdditiveBlending, uniforms, fog: false, vary: "varying vec2 vU; varying vec3 vC;", vertHead: `attribute vec3 aAt; attribute vec3 aTint; ${DEPTH}`,
      vertex: `${FACE} vec4 c=viewMatrix*vec4(aAt,1.); float z=-c.z; vec4 s=projectionMatrix*c; vec2 q=s.xy/s.w*.5+.5; float on=uNight*smoothstep(170.,235.,z)*smoothstep(2600.,900.,z); if(on>.01) on*=step(z-1.-z*.01,depthAt(clamp(q,0.,1.))); vU=p.xy; vC=aTint*on*(.75+.25*sin(uTime*2.+aAt.x)); wp=vec4(aAt+(right*p.x+up*p.y)*(.28+z*.0026)*step(.01,on),1.);`,
      fragment: "float d=length(vU); if(d>1.) discard; c=vC*exp(-d*d*5.)*.85; alpha=1.;",
    }))
    beacons.forEach(([x, y, z, ...tint], i) => { this.far.data[0].array.set([x, y, z], i * 3); this.far.data[1].array.set(tint, i * 3) })
    this.far.flush(beacons.length)

    // Smoke, dust and spray: soft puffs lit by the sky, the sun and street lamps.
    this.puffs = []
    this.clouds = new Swarm(engine, 260, { aAt: 4, aLook: 4, aTint: 3 }, unlit({
      name: "puff", ...CLEAR, uniforms, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vary: "varying vec2 vU; varying vec4 vL; varying vec3 vC; varying float vZ; varying vec3 vR,vT;",
      vertHead: "attribute vec4 aAt; attribute vec4 aLook; attribute vec3 aTint;",
      vertex: `${FACE} float t=aLook.y,co=cos(t),si=sin(t); vec2 k=mat2(co,si,-si,co)*p.xy; vU=p.xy; vL=aLook; vC=aTint; vR=right*co+up*si; vT=up*co-right*si; wp=vec4(aAt.xyz+(right*k.x+up*k.y)*aAt.w,1.); vZ=-(viewMatrix*wp).z;`,
      head: "uniform sampler2D tDepth; uniform vec2 clip; float depthAt(vec2 q){ return clip.x*clip.y/(clip.y-textureLod(tDepth,q,0.).r*(clip.y-clip.x)); }",
      fragment: /* glsl */ `
float d=length(vU); if(d>1.) discard;
float n=fbm(vU*1.9+vL.z*40.)*.75+vnoise(vU*7.+vL.z*90.)*.25; alpha=vL.x*smoothstep(1.,.15,d+(n-.5)*1.1)*smoothstep(0.,.7,depthAt(gl_FragCoord.xy/uRes)-vZ)*smoothstep(.4,1.6,vZ);
vec3 N=normalize(vR*vU.x+vT*vU.y+V*sqrt(max(1.-d*d,0.))+(n-.5)*.6);
vec3 light=textureLod(uIrr,envUV(N),0.).rgb*openAt(P).x*.32+uSunCol*(.35+.65*saturate(dot(N,uSun)))*.3*sunShadow(P,uSun)+lampAt(P)*.3+headlights(P,-V)*.12;
c=vC*light;`,
    }))
    this.clouds.mesh.material.fragmentShader = this.clouds.mesh.material.fragmentShader.replace("gl_FragColor=finish(fogged(c,P),alpha);", "gl_FragColor=finish(fogged(c,P)*alpha,alpha);")

    this.bits = []
    this.sparks = new Swarm(engine, 160, { aAt: 4, aGo: 3, aTint: 3 }, unlit({
      name: "spark", ...CLEAR, blending: AdditiveBlending, uniforms, fog: false,
      vary: "varying vec2 vU; varying vec3 vC; varying float vZ;",
      vertHead: "attribute vec4 aAt; attribute vec3 aGo; attribute vec3 aTint;",
      vertex: "vec3 away=normalize(aAt.xyz-cameraPosition),side=normalize(cross(aGo,away)+1e-4); vU=p.xy; vC=aTint; wp=vec4(aAt.xyz+aGo*p.x*.5+side*p.y*aAt.w,1.); vZ=-(viewMatrix*wp).z;",
      head: "uniform sampler2D tDepth; uniform vec2 clip;",
      fragment: "float z=clip.x*clip.y/(clip.y-textureLod(tDepth,gl_FragCoord.xy/uRes,0.).r*(clip.y-clip.x)); if(z<vZ-.05) discard; c=vC*(1.-abs(vU.y))*(.35+.65*smoothstep(-1.,.8,vU.x)); alpha=1.;",
    }))

    this.rain = new Swarm(engine, 5200, { aSeed: 3 }, unlit({
      name: "rain", ...CLEAR, uniforms: { ...uniforms, uGo: (this.drift = { value: new Vector3() }) }, blending: AdditiveBlending, fog: false,
      vary: "varying vec2 vU; varying float vZ,vK;",
      vertHead: "attribute vec3 aSeed; uniform vec3 uGo;",
      vertex: "vec3 box=vec3(26.,15.,26.),v=vec3(1.6,-13.-3.*aSeed.x,.9); vec3 q=(fract(aSeed+(v*uTime-cameraPosition)/box)-.5)*box,o=cameraPosition+q,go=v*.03-uGo*.011; vec3 side=normalize(cross(go,normalize(q))); vU=p.xy; vK=step(fract(aSeed.x*7.),uRain)*smoothstep(13.,8.,length(q))*smoothstep(.7,2.2,length(q)); wp=vec4(o+go*p.x*.5+side*p.y*(.0022+.0009*length(q)),1.); vZ=-(viewMatrix*wp).z;",
      head: "uniform sampler2D tDepth; uniform vec2 clip;",
      fragment: "float z=clip.x*clip.y/(clip.y-textureLod(tDepth,gl_FragCoord.xy/uRes,0.).r*(clip.y-clip.x)); if(vK<=0.||z<vZ) discard; c=(textureLod(uIrr,envUV(vec3(0.,1.,0.)),0.).rgb*.11+lampAt(P)*.16+headlights(P,-V)*.1)*vK*(1.-vU.y*vU.y)*(1.-vU.x*vU.x)*.8; alpha=1.;",
    }))
    this.rain.data[0].array.forEach((_, i, a) => (a[i] = Math.random()))
    this.rain.data[0].needsUpdate = true

    // Skid marks lie on the road itself, so they belong to the solid scene.
    const most = (this.marks = 1400), g = new BufferGeometry()
    this.skid = { at: new BufferAttribute(new Float32Array(most * 12), 3).setUsage(DynamicDrawUsage), dark: new BufferAttribute(new Float32Array(most * 8), 2).setUsage(DynamicDrawUsage), n: 0, last: [] }
    g.setAttribute("position", this.skid.at)
    g.setAttribute("aDark", this.skid.dark)
    g.setIndex(Array.from({ length: most }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)).flat())
    this.skid.mesh = new Mesh(g, unlit({ name: "skid", transparent: true, forceSinglePass: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vary: "varying vec2 vD;", vertHead: "attribute vec2 aDark;", vertex: "vD=aDark; wp=vec4(p,1.);", fragment: "c=vec3(.004); if(vD.x>=1.){ vec3 up=vec3(0.,1.,0.); c=vec3(.05,.036,.022)/PI*(textureLod(uIrr,envUV(up),0.).rgb*openAt(P).x+uSunCol*max(uSun.y,0.)*sunShadow(P,up)+lampAt(P)+headlights(P,up)); } float grain=.55+.45*vnoise(P.xz*vec2(24.)); alpha=fract(vD.x*.999)*grain*smoothstep(1.,.55,abs(vD.y))*.85;", side: 2 }))
    this.skid.mesh.frustumCulled = this.skid.mesh.matrixAutoUpdate = false
    this.skid.mesh.renderOrder = 20
    engine.scene.add(this.skid.mesh)

    this.loose = []
    this.jets = []
  }

  glow(x, y, z, r, g, b, size) {
    const { halos } = this, i = this.halo
    if (i >= halos.most) return
    halos.data[0].array.set([x, y, z, size], i * 4)
    halos.data[1].array.set([r, g, b], i * 3)
    this.halo++
  }

  /** One puff. `kind` is smoke, dust, sand, spray from a road or foam from the sea. */
  puff(x, y, z, kind = "smoke", { power = 1, vx = 0, vy = 0.6, vz = 0 } = {}) {
    if (this.puffs.length >= this.clouds.most) this.puffs.shift()
    const tint = { smoke: [1, 1, 1.02], dust: [0.75, 0.62, 0.46], sand: [1, 0.86, 0.62], spray: [0.92, 0.97, 1.05], foam: [0.82, 1, 1.18] }[kind], wet = kind === "spray" || kind === "foam"
    this.puffs.push({ x, y, z, vx: vx + rand(-0.5, 0.5), vy: vy + rand(0, 0.5), vz: vz + rand(-0.5, 0.5), age: 0, life: wet ? rand(0.4, 0.8) : rand(1.1, 2.4), size: rand(0.25, 0.5) * (kind === "foam" ? 0.7 : 1), grow: kind === "foam" ? 1.1 : wet ? 2.2 : rand(1.1, 2.2), turn: rand(0, 6), spin: rand(-0.7, 0.7), seed: Math.random(), thick: (kind === "foam" ? 0.2 : wet ? 0.24 : 0.42) * power, tint, heavy: kind === "foam" ? 7 : wet ? 4 : -0.15, floor: kind === "foam" ? SEA : 0.05 })
  }

  spark(x, y, z, vx, vy, vz, { life = rand(0.25, 0.7), tint = [14, 6.5, 1.8], size = 0.012, drop = 12 } = {}) {
    if (this.bits.length >= this.sparks.most) this.bits.shift()
    this.bits.push({ x, y, z, vx, vy, vz, age: 0, life, tint, size, drop })
  }

  /** Fire from the exhausts: a blue jet while the nitro burns, a short orange pop between gears. */
  flame(at, dx, dz, power, pop = false) {
    const n = rand(0.8, 1.2) * power
    this.glow(at.x, at.y, at.z, ...(pop ? [0.9 * n, 0.36 * n, 0.1 * n] : [0.16 * n, 0.4 * n, 1.5 * n]), 0.62)
    for (let k = 0; k < 10; k++) {
      const far = k * 0.05 * n, left = 1 - k / 10, heart = left * left * left
      this.glow(at.x + dx * far, at.y, at.z + dz * far, ...(pop ? [(left + 3 * heart) * n, (0.4 * left + 1.7 * heart) * n, 0.7 * heart * n] : [(0.2 * left + 2 * heart) * n, (0.5 * left + 2.4 * heart) * n, (2.2 * left + 2.4 * heart) * n]), 0.13 + 0.15 * left)
    }
  }

  /** A stretch of tyre mark. `id` is the wheel, `dark` how strongly it rubs; `soft` ground is torn rather than blackened. */
  rub(id, x, y, z, nx, nz, dark, width = 0.13, soft = false) {
    const { skid, marks } = this, was = skid.last[id], now = { x, y: y + 0.012, z, nx: nx * width, nz: nz * width, dark }
    if (dark < 0.05) { skid.last[id] = null; return }
    if (was && Math.hypot(was.x - x, was.z - z) < 0.22) return
    if (was && Math.hypot(was.x - x, was.z - z) < 4) {
      const i = skid.n++ % marks, k = soft ? 1 : 0
      skid.at.array.set([was.x - was.nx, was.y, was.z - was.nz, was.x + was.nx, was.y, was.z + was.nz, x + now.nx, now.y, z + now.nz, x - now.nx, now.y, z - now.nz], i * 12)
      skid.dark.array.set([k + was.dark * 0.98, -1, k + was.dark * 0.98, 1, k + dark * 0.98, 1, k + dark * 0.98, -1], i * 8)
      skid.fresh = Math.min(skid.fresh ?? i, i)
      skid.to = Math.max(skid.to ?? i, i)
    }
    skid.last[id] = now
  }

  /** Sends a street object flying and leaves its place empty until `mend` puts it back. */
  knock(solid, vx, vz) {
    const { kind, index, at } = solid, speed = Math.hypot(vx, vz), size = at.scale ?? 1
    this.city.hide(kind, index, true)
    this.city.missing.push(solid)
    const mesh = new Mesh(this.city.shape(kind), this.city.materials.things)
    mesh.matrixAutoUpdate = false
    this.engine.scene.add(mesh)
    const twin = this.engine.shadows.cast(mesh, { rings: 1 }), tall = { lamp: 4, lampTwin: 4, signal: 3, globe: 1.7 }[kind] || 0.45
    this.loose.push({ solid, mesh, twin, tall, size, x: at.x, y: (at.y ?? 0) + tall, z: at.z, vx: vx * rand(0.8, 1.15), vy: 2.4 + speed * rand(0.12, 0.24), vz: vz * rand(0.8, 1.15), turn: at.turn ?? 0, rx: 0, rz: 0, wx: (vz / (speed + 1)) * rand(3, 8), wz: (-vx / (speed + 1)) * rand(3, 8), age: 0 })
    if (kind === "hydrant") this.jets.push({ x: at.x, z: at.z, age: 0 })
    for (let i = 0; i < 6; i++) this.spark(at.x, (at.y ?? 0) + 0.3, at.z, vx * 0.4 + rand(-3, 3), rand(1, 4), vz * 0.4 + rand(-3, 3))
  }

  /** `go` is how fast the camera moves, so rain slants into the windscreen. */
  update(dt, go) {
    const { camera } = this.engine, { puffs, bits, loose, jets, clouds, sparks } = this
    for (const j of jets) {
      j.age += dt
      const power = Math.min(1, (14 - j.age) / 2)
      for (let k = 0; k < 2; k++) this.puff(j.x, 0.4 + rand(0, 2.4) * power, j.z, "spray", { power: 1.3, vy: 7.5 * power, vx: rand(-0.6, 0.6), vz: rand(-0.6, 0.6) })
    }
    if (jets[0]?.age > 14) jets.shift()

    let n = 0
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i]
      p.age += dt
      if (p.age >= p.life) { puffs.splice(i--, 1); continue }
      const drag = Math.exp(-dt * 1.7), t = p.age / p.life
      p.vx *= drag
      p.vz *= drag
      p.vy = p.vy * Math.exp(-dt * 0.9) - p.heavy * dt
      p.x += p.vx * dt
      p.y = Math.max(p.y + p.vy * dt, p.floor)
      p.z += p.vz * dt
      p.size += p.grow * dt * (1 - t * 0.6)
      p.turn += p.spin * dt
      clouds.data[0].array.set([p.x, p.y, p.z, p.size], n * 4)
      clouds.data[1].array.set([p.thick * Math.min(1, t * 9) * (1 - t) * (1 - t * 0.4), p.turn, p.seed, 0], n * 4)
      clouds.data[2].array.set(p.tint, n * 3)
      n++
    }
    clouds.flush(n)

    n = 0
    for (let i = 0; i < bits.length; i++) {
      const p = bits[i]
      p.age += dt
      if (p.age >= p.life) { bits.splice(i--, 1); continue }
      p.vy -= p.drop * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < 0.03 && p.vy < 0) (p.y = 0.03), (p.vy *= -0.4), (p.vx *= 0.7), (p.vz *= 0.7)
      const k = 1 - p.age / p.life
      sparks.data[0].array.set([p.x, p.y, p.z, p.size], n * 4)
      sparks.data[1].array.set([p.vx * 0.03, p.vy * 0.03, p.vz * 0.03], n * 3)
      sparks.data[2].array.set([p.tint[0] * k, p.tint[1] * k, p.tint[2] * k], n * 3)
      n++
    }
    sparks.flush(n)
    this.rain.flush(G.uRain.value > 0.02 ? this.rain.most : 0)
    this.drift.value.copy(go)

    for (let i = 0; i < loose.length; i++) {
      const o = loose[i]
      o.age += dt
      if (o.age > 7) {
        o.mesh.removeFromParent()
        o.twin.removeFromParent()
        loose.splice(i--, 1)
        continue
      }
      const floor = groundAt(o.x, o.z, o.y).y + 0.12
      o.vy -= 14 * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      o.z += o.vz * dt
      if (o.y < floor) {
        o.y = floor
        if (o.vy < -1.5) (o.vy *= -0.32), (o.vx *= 0.62), (o.vz *= 0.62), (o.wx *= 0.5), (o.wz *= 0.5)
        else {
          o.vy = 0
          o.vx *= Math.exp(-dt * 3)
          o.vz *= Math.exp(-dt * 3)
          // Come to rest lying down.
          o.wx = (Math.round(o.rx / (Math.PI / 2) || 1) * (Math.PI / 2) - o.rx) * 4
          o.wz *= Math.exp(-dt * 4)
        }
      }
      o.rx += o.wx * dt
      o.rz += o.wz * dt
      const gone = Math.max(0, (o.age - 6) * 1)
      o.mesh.matrixWorld.makeRotationFromEuler(turn.set(o.rx, 0, o.rz)).multiply(spin.makeRotationY(o.turn)).multiply(spin.makeTranslation(0, -o.tall, 0)).scale(size.setScalar(o.size * (1 - gone))).setPosition(0, 0, 0)
      // The shape turns about its middle rather than its foot.
      offset.set(0, -o.tall * o.size, 0).applyEuler(turn)
      o.mesh.matrixWorld.setPosition(o.x + offset.x, o.y + offset.y - gone * 0.4, o.z + offset.z)
    }

    const { skid } = this
    if (skid.fresh !== undefined) {
      for (const [a, k] of [[skid.at, 12], [skid.dark, 8]]) { a.clearUpdateRanges(); a.addUpdateRange(skid.fresh * k, (skid.to - skid.fresh + 1) * k); a.needsUpdate = true }
      skid.fresh = skid.to = undefined
    }
    this.halos.flush(this.halo)
    this.halo = 0
    // Broken things are back in place once nobody is near enough to see them return.
    for (const s of [...this.city.missing]) if (Math.hypot(s.at.x - camera.position.x, s.at.z - camera.position.z) > 260) this.city.mend(s)
  }
}
const turn = new Euler(), spin = new Matrix4(), size = new Vector3(), offset = new Vector3()
