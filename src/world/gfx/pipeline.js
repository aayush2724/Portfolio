import { DepthTexture, Matrix4, MultiplyBlending, UnsignedIntType, Vector2, Vector3 } from "three"
import { G, NOISE, black } from "./shared"
import { buffer, pass } from "./pass"

const DEPTH = /* glsl */ `
uniform sampler2D tDepth; uniform vec2 clip,lens;
float depthAt(vec2 q){ return clip.x*clip.y/(clip.y-textureLod(tDepth,q,0.).r*(clip.y-clip.x)); }
vec3 viewAt(vec2 q){ float z=depthAt(q); return vec3((q*2.-1.)*lens.xy*z,-z); }
`
/** How many moving cars get their own answer to how fast they cross the picture. */
const RIDES = 5
const MOVE = /* glsl */ `
uniform mat4 inv,prev,ride[${RIDES}],rideInv[${RIDES}]; uniform vec3 rideBox[${RIDES}]; uniform int rides; uniform vec2 shift;
// How far this pixel moved since last frame. Cars move on their own, so what lies inside their boxes moves with them.
vec2 motion(vec2 q,float d){
  vec4 at=inv*vec4(vec3(q,d)*2.-1.,1.); at/=at.w; vec4 w=at;
  for(int i=0;i<rides;i++){ vec3 l=(rideInv[i]*at).xyz; if(l.y>.05&&all(lessThan(abs(l),rideBox[i]))){ w=ride[i]*vec4(l,1.); break; } }
  vec4 c=prev*w; return q+shift-(c.xy/c.w*.5+.5); }
`
const JITTER = Array.from({ length: 16 }, (_, i) => {
  const halton = (n, b) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b) } return r }
  return [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]
})

export default class Pipeline {
  /** With `quick`, soft shadows take fewer samples and glows start from a smaller picture. */
  constructor(renderer, quick) {
    this.renderer = renderer
    this.quick = quick
    this.size = new Vector2()
    this.scale = 1
    this.frame = 0
    this.options = { ao: true, blur: true, rays: true }
    this.exposure = 1
    this.fx = { boost: 0, aberration: 0, fade: 0, focus: 0 }
    this.matrix = { inv: new Matrix4(), prev: new Matrix4(), now: new Matrix4(), proj: new Matrix4() }
    const v = (value) => ({ value }), each = (make) => Array.from({ length: RIDES }, make)
    const m = (this.shared = { tDepth: v(null), clip: v(new Vector2()), lens: v(new Vector2()), inv: v(this.matrix.inv), prev: v(this.matrix.prev), ride: v(each(() => new Matrix4())), rideInv: v(each(() => new Matrix4())), rideBox: v(each(() => new Vector3())), rides: v(0), shift: v(new Vector2()) })

    this.ao = pass(`${NOISE}${DEPTH} uniform float frame; uniform vec2 res;
void main(){ float raw=textureLod(tDepth,uv,0.).r; if(raw>=.99999){ gl_FragColor=vec4(1.); return; }
 vec2 px=1./res; vec3 P=viewAt(uv),r=viewAt(uv+vec2(px.x,0.)),l=viewAt(uv-vec2(px.x,0.)),u=viewAt(uv+vec2(0.,px.y)),d=viewAt(uv-vec2(0.,px.y));
 vec3 dx=abs(r.z-P.z)<abs(l.z-P.z)?r-P:P-l,dy=abs(u.z-P.z)<abs(d.z-P.z)?u-P:P-d; vec3 N=normalize(cross(dx,dy)),V=normalize(-P);
 float R=clamp(-P.z*.09,1.1,4.5); vec2 sc=vec2(.5/lens.x,.5/lens.y)*R/(-P.z); sc*=min(1.,.16/max(sc.x,sc.y));
 float n1=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(frame,64.),vec2(.06711056,.00583715)))),n2=hash2(gl_FragCoord.xy+frame*1.7),a=0.;
 for(int s=0;s<2;s++){ float ph=(float(s)+n1)*1.5707963; vec3 D=vec3(cos(ph),sin(ph),0.),ax=normalize(cross(D,V)),pn=N-ax*dot(N,ax); float pl=length(pn)+1e-5,cn=clamp(dot(pn,V)/pl,0.,1.);
  float n=sign(dot(D-V*dot(D,V),pn))*acos(cn);
  for(int k=0;k<2;k++){ float sd=k==0?-1.:1.,c=-1.; for(int t=0;t<${quick ? 3 : 4};t++){ float f=(float(t)+.3+n2)/${quick ? 3 : 4}.; vec2 q=uv+sd*D.xy*sc*f*f; vec3 S=viewAt(q)-P; float L=length(S); c=max(c,mix(dot(S,V)/L,-1.,clamp(L*L/(R*R),0.,1.))); }
   float h=n+clamp(sd*acos(clamp(c,-1.,1.))-n,-1.5707963,1.5707963); a+=pl*.25*(cn+2.*h*sin(n)-cos(2.*h-n)); } }
 gl_FragColor=vec4(vec3(clamp(a*.5,0.,1.)),1.); }`, { ...m, frame: G.uFrame, res: v(new Vector2()) })
    // Ambient occlusion darkens the frame by multiplying, and fades out in the haze.
    this.aoApply = pass(`${DEPTH} uniform sampler2D tAo; uniform vec2 res; uniform float power;
void main(){ float z=depthAt(uv),s=0.,w=0.; vec2 px=1./res; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 q=uv+vec2(x,y)*px; float k=exp(-abs(depthAt(q)-z)*4./(1.+z*.05)); s+=textureLod(tAo,q,0.).r*k; w+=k; }
 float a=mix(pow(clamp(s/max(w,1e-4),0.,1.),power),1.,smoothstep(120.,420.,z)); gl_FragColor=vec4(vec3(a),1.); }`,
    { ...m, tAo: v(null), res: v(new Vector2()), power: v(1.35) }, { blending: MultiplyBlending })

    this.taa = pass(`uniform sampler2D tNow,tOld,tDepth; uniform vec2 inRes,outRes,jit; uniform float keep;
${MOVE}
vec3 toY(vec3 c){ c*=1./(1.+max(c.r,max(c.g,c.b))); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
vec3 fromY(vec3 c){ vec3 r=vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); r=max(r,vec3(0.)); return r/max(1.-max(r.r,max(r.g,r.b)),1e-3); }
vec3 old(vec2 q){ vec2 p=q*outRes,c=floor(p-.5)+.5,f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(c-1.)/outRes,b=(c+w2/w)/outRes,d=(c+2.)/outRes;
 vec4 s=vec4(textureLod(tOld,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(tOld,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(tOld,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(tOld,vec2(d.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(tOld,vec2(b.x,d.y),0.).rgb,1.)*w.x*w3.y;
 return max(s.rgb/s.a,vec3(0.)); }
void main(){ vec2 p=uv*inRes-jit,c=floor(p); vec3 s=vec3(0.),m1=vec3(0.),m2=vec3(0.); float w=0.,best=0.,near=1.; vec2 at=uv; ivec2 lim=ivec2(inRes)-1;
 for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec2 q=clamp(ivec2(c)+ivec2(x,y),ivec2(0),lim); vec3 k=toY(texelFetch(tNow,q,0).rgb); vec2 d=vec2(q)+.5-p; float g=exp(-3.6*dot(d,d)); s+=k*g; w+=g; best=max(best,g); m1+=k; m2+=k*k;
  float z=texelFetch(tDepth,q,0).r; if(z<near){ near=z; at=(vec2(q)+.5)/inRes; } }
 vec3 now=s/w; m1/=9.; vec3 sd=sqrt(max(m2/9.-m1*m1,0.)); vec2 vel=motion(at,near); vec2 q=uv-vel;
 if(keep<.5||any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))){ gl_FragColor=vec4(fromY(now),1.); return; }
 vec3 h=toY(old(q)); float sp=length(vel*outRes); vec3 e=sd*mix(1.35,.9,clamp(sp*.05,0.,1.))+1e-4; vec3 off=h-m1; vec3 un=abs(off/e); float mx=max(un.x,max(un.y,un.z)); if(mx>1.) h=m1+off/mx;
 float a=mix(.075,.24,clamp(sp*.04,0.,1.))*mix(.35,1.,best); gl_FragColor=vec4(fromY(mix(h,now,a)),1.); }`,
    { ...m, tNow: v(null), tOld: v(null), inRes: v(new Vector2()), outRes: v(new Vector2()), jit: v(new Vector2()), keep: v(0) })

    this.down = pass(`uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(float x,float y){ return min(textureLod(t,uv+vec2(x,y)*px,0.).rgb,vec3(90.)); }
void main(){ vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
 if(first>.5){ vec3 q0=(a+b+d+e)*.25,q1=(b+c+e+f)*.25,q2=(d+e+g+h)*.25,q3=(e+f+h+i)*.25,q4=(j+k+l+m)*.25; vec4 w=1./(1.+vec4(dot(q0,vec3(.33)),dot(q1,vec3(.33)),dot(q2,vec3(.33)),dot(q3,vec3(.33)))); float v=1./(1.+dot(q4,vec3(.33)));
  gl_FragColor=vec4((q0*w.x+q1*w.y+q2*w.z+q3*w.w+q4*v*4.)/(w.x+w.y+w.z+w.w+v*4.),1.); return; }
 gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.); }`, { t: v(null), px: v(new Vector2()), first: v(0) })
    this.up = pass(`uniform sampler2D t,base; uniform vec2 px; uniform float mixUp;
vec3 s(float x,float y){ return textureLod(t,uv+vec2(x,y)*px,0.).rgb; }
void main(){ vec3 c=(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.)+2.*(s(0.,1.)+s(-1.,0.)+s(1.,0.)+s(0.,-1.))+4.*s(0.,0.))/16.; gl_FragColor=vec4(mix(textureLod(base,uv,0.).rgb,c,mixUp),1.); }`, { t: v(null), base: v(null), px: v(new Vector2()), mixUp: v(0.62) })
    this.rays = pass(`uniform sampler2D t,tDepth; uniform vec3 at; uniform float frame;
void main(){ vec2 d=(at.xy-uv)/20.*.9,q=uv+d*fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(frame,64.),vec2(.06711056,.00583715)))); vec3 s=vec3(0.); float w=1.; for(int i=0;i<20;i++){ if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))) s+=min(textureLod(t,q,0.).rgb,vec3(24.))*step(.99999,textureLod(tDepth,q,0.).r)*w; w*=.95; q+=d; }
 float f=length((at.xy-uv)*vec2(1.6,1.)); gl_FragColor=vec4(s/20.*exp(-f*2.6)*at.z,1.); }`, { t: v(null), tDepth: m.tDepth, at: v(new Vector3()), frame: G.uFrame })
    // The shafts are drawn small and grainy. Their grain evens out over any nine neighbours.
    this.even = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) s+=textureLod(t,uv+vec2(x,y)*px,0.).rgb; gl_FragColor=vec4(s/9.,1.); }`, { t: v(null), px: v(new Vector2()) })
    // How bright the picture is on the whole, remembered in one pixel so the change takes a moment, like an eye.
    this.meter = pass(`uniform sampler2D t,old; uniform float k,exposure; void main(){ float s=0.,w=0.; for(int y=0;y<5;y++) for(int x=0;x<7;x++){ vec2 q=(vec2(x,y)+.5)/vec2(7.,5.); float g=exp(-dot(q-vec2(.5,.42),q-vec2(.5,.42))*5.); s+=log(1e-3+min(dot(textureLod(t,q,0.).rgb,vec3(.2126,.7152,.0722))*exposure,4.))*g; w+=g; } gl_FragColor=vec4(mix(textureLod(old,vec2(.5),0.).r,s/w,k),0.,0.,1.); }`, { t: v(null), old: v(null), k: v(1), exposure: v(1) })
    this.eyes = [buffer(1, 1), buffer(1, 1)]
    this.final = pass(`${NOISE} uniform sampler2D t,tBloom,tRays,tDepth,tEye; uniform vec2 res; uniform float exposure,blur,frame,bloom,sat,boost,aberration,fade,rays,sharp; uniform vec3 lift,gain;
${MOVE}
vec3 aces(vec3 c){ c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
void main(){ vec2 px=1./res; vec3 c=textureLod(t,uv,0.).rgb; vec2 q=uv-.5;
 vec2 v=vec2(0.); if(blur>0.) v=motion(uv,textureLod(tDepth,uv,0.).r)*blur; float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(frame,64.),vec2(.06711056,.00583715))));
 float len=length(v*res); if(len>1.5){ v*=min(1.,14./len); vec3 s=c; float w=1.; for(int i=0;i<8;i++){ vec2 k=uv+v*((float(i)+n)/8.-.5); s+=textureLod(t,clamp(k,px,1.-px),0.).rgb; w+=1.; } c=s/w; }
 else if(sharp>0.){ vec3 a=textureLod(t,uv+vec2(px.x,0.),0.).rgb,b=textureLod(t,uv-vec2(px.x,0.),0.).rgb,e=textureLod(t,uv+vec2(0.,px.y),0.).rgb,f=textureLod(t,uv-vec2(0.,px.y),0.).rgb; vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f))); c=clamp(c+(c*4.-a-b-e-f)*sharp,lo,hi); }
 if(aberration>0.&&len<=1.5){ vec2 k=q*dot(q,q)*aberration; c.r=textureLod(t,uv+k,0.).r; c.b=textureLod(t,uv-k,0.).b; }
 c=mix(c,textureLod(tBloom,uv,0.).rgb,bloom);
 if(rays>0.) c+=textureLod(tRays,uv,0.).rgb*rays;
 c*=exposure*(1.-dot(q,q)*.62)*clamp(exp((log(.17)-textureLod(tEye,vec2(.5),0.).r)*.42),.72,1.75);
 c=max(c*gain+lift*.02,0.); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.);
 c=aces(c); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(hash32(gl_FragCoord.xy+fract(frame*.137)*311.)-.5)*(.008*(1.-min(l,1.)*.4)+.002); gl_FragColor=vec4(c*(1.-fade),1.); }`,
    { ...m, t: v(null), tBloom: v(null), tRays: v(black), tEye: v(null), res: v(new Vector2()), exposure: v(1), blur: v(0), frame: G.uFrame, bloom: v(0.07), sat: v(1.08), boost: v(0), aberration: v(0), fade: v(0), rays: v(0), sharp: v(0.22), lift: v(new Vector3(0, 0, 0)), gain: v(new Vector3(1, 1, 1)) })
  }

  setSize(width, height, scale) {
    const w = Math.max(2, Math.round(width)), h = Math.max(2, Math.round(height))
    const iw = Math.max(2, Math.round(w * scale)), ih = Math.max(2, Math.round(h * scale))
    if (this.scene && this.size.x === w && this.size.y === h && this.scene.width === iw && this.scene.height === ih) return
    const outputs = !this.history || this.size.x !== w || this.size.y !== h
    this.size.set(w, h)
    this.scale = scale
    this.free(outputs)
    this.scene = buffer(iw, ih, { depthBuffer: true, depthTexture: new DepthTexture(iw, ih, UnsignedIntType) })
    // The same picture without its depth attached, so later passes may read that depth while they draw.
    this.lit = buffer(iw, ih)
    this.lit.texture.dispose()
    this.lit.texture = this.scene.texture
    this.renderer.setRenderTarget(this.scene)
    this.renderer.setRenderTarget(this.lit)
    this.half = this.options.ao ? buffer(iw >> 1, ih >> 1) : null
    if (outputs) {
      this.history = [buffer(w, h), buffer(w, h)]
      this.mips = []
      for (let i = this.quick ? 2 : 1; i <= 6; i++) this.mips.push(buffer(Math.max(2, w >> i), Math.max(2, h >> i)))
      this.ups = this.mips.slice(0, -1).map((t) => buffer(t.width, t.height))
      if (this.options.rays) {
        this.ray = buffer(Math.max(2, w >> 2), Math.max(2, h >> 2))
        this.shafts = buffer(this.ray.width, this.ray.height)
      }
      this.fresh = true
    }
    G.uRes.value.set(iw, ih)
  }

  free(outputs = true) {
    this.scene?.depthTexture.dispose()
    this.scene?.dispose()
    this.lit?.dispose()
    this.half?.dispose()
    if (outputs) [...(this.history || []), ...(this.mips || []), ...(this.ups || []), this.ray, this.shafts].forEach((t) => t?.dispose())
  }

  /** Shifts the camera by part of a pixel; the shifts average into smooth edges. */
  jitter(camera) {
    const [x, y] = JITTER[this.frame % JITTER.length], { width, height } = this.scene
    camera.updateMatrixWorld()
    this.matrix.prev.copy(this.matrix.now)
    this.matrix.now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (this.fresh) this.matrix.prev.copy(this.matrix.now)
    this.matrix.proj.copy(camera.projectionMatrix)
    camera.projectionMatrix.elements[8] += (2 * x) / width
    camera.projectionMatrix.elements[9] += (2 * y) / height
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.matrix.inv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
    this.taa.uniforms.jit.value.set(x, y)
    const s = this.shared
    s.shift.value.set(x / width, y / height)
    s.tDepth.value = this.scene.depthTexture
    s.clip.value.set(camera.near, camera.far)
    s.lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5])
  }

  /** Cars worth keeping sharp while the street blurs, nearest first: where each was this frame and last, and its size. */
  setRides(list) {
    const { ride, rideInv, rideBox, rides } = this.shared
    rides.value = Math.min(list.length, RIDES)
    for (let i = 0; i < rides.value; i++) {
      rideInv.value[i].copy(list[i].now).invert()
      ride.value[i].copy(list[i].last)
      rideBox.value[i].copy(list[i].box)
    }
  }

  /** Darkens corners and contact points. Runs after solid things and before smoke, glass and glows. */
  shade(mark = () => {}) {
    if (!this.options.ao) return
    mark("ao")
    const { half } = this
    this.ao.uniforms.res.value.set(half.width, half.height)
    this.ao.draw(this.renderer, half)
    this.aoApply.uniforms.tAo.value = half.texture
    this.aoApply.uniforms.res.value.set(half.width, half.height)
    this.aoApply.draw(this.renderer, this.lit)
  }

  /** Turns the rendered frame into the final picture. `sun` is its place on screen, with its strength in z. */
  finish(camera, sun, mark = () => {}, dt = 0) {
    const { renderer, scene, history, mips, ups, options: o, fresh } = this
    camera.projectionMatrix.copy(this.matrix.proj)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    mark("taa")
    const [old, now] = this.frame % 2 ? history : [history[1], history[0]]
    const t = this.taa.uniforms
    t.tNow.value = this.lit.texture
    t.tOld.value = old.texture
    t.inRes.value.set(scene.width, scene.height)
    t.outRes.value.copy(this.size)
    t.keep.value = this.fresh ? 0 : 1
    this.taa.draw(renderer, now)
    this.fresh = false
    mark("bloom")
    let from = now
    mips.forEach((to, i) => {
      this.down.uniforms.t.value = from.texture
      const step = !i && this.quick ? 2 : 1
      this.down.uniforms.px.value.set(step / from.width, step / from.height)
      this.down.uniforms.first.value = i ? 0 : 1
      this.down.draw(renderer, to)
      from = to
    })
    for (let i = ups.length - 1; i >= 0; i--) {
      this.up.uniforms.t.value = from.texture
      this.up.uniforms.base.value = mips[i].texture
      this.up.uniforms.px.value.set(1 / from.width, 1 / from.height)
      this.up.draw(renderer, ups[i])
      from = ups[i]
    }
    const [seen, sees] = this.frame % 2 ? this.eyes : [this.eyes[1], this.eyes[0]], e = this.meter.uniforms
    e.t.value = mips.at(-1).texture
    e.old.value = seen.texture
    e.exposure.value = this.exposure
    e.k.value = fresh ? 1 : 1 - Math.exp(-dt * 1.8)
    this.meter.draw(renderer, sees)
    const f = this.final.uniforms
    f.tEye.value = sees.texture
    f.rays.value = 0
    if (o.rays && sun && sun.z > 0) {
      this.rays.uniforms.t.value = mips[this.quick ? 0 : 1].texture
      this.rays.uniforms.at.value.copy(sun)
      this.rays.draw(renderer, this.ray)
      this.even.uniforms.t.value = this.ray.texture
      this.even.uniforms.px.value.set(1 / this.ray.width, 1 / this.ray.height)
      this.even.draw(renderer, this.shafts)
      f.tRays.value = this.shafts.texture
      f.rays.value = 1
    }
    mark("final")
    f.t.value = now.texture
    f.tBloom.value = from.texture
    f.res.value.copy(this.size)
    f.exposure.value = this.exposure
    f.blur.value = o.blur ? 0.16 : 0
    f.aberration.value = this.fx.aberration
    f.fade.value = this.fx.fade
    this.final.draw(renderer, null)
    this.frame++
    mark(null)
  }

  dispose() {
    this.free()
    this.eyes.forEach((t) => t.dispose())
    ;[this.ao, this.aoApply, this.taa, this.down, this.up, this.rays, this.even, this.meter, this.final].forEach((p) => p.dispose())
  }
}
