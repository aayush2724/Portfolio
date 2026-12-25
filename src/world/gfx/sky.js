import { BackSide, Color, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, RepeatWrapping, SphereGeometry, Vector3, WebGL3DRenderTarget } from "three"
import { G, NOISE, black, unlit } from "./shared"
import { buffer, pass } from "./pass"

// Earth's air, in kilometres. Scattering follows Hillaire's 2020 sky model.
const SUNLIGHT = 14 // brightness of the sun above the air
const AIR = /* glsl */ `
#define PI 3.14159265359
const float Rg=6360.,Rt=6460.; const vec3 bR=vec3(5.802,13.558,33.1)*1e-3; const float bM=3.996e-3,bA=4.4e-3; const vec3 bO=vec3(.650,1.881,.085)*1e-3;
uniform sampler2D tT,tM; uniform vec3 sun;
float hit(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r; if(c>0.&&b>0.) return -1.; float D=b*b-c; if(D<0.) return -1.; D=sqrt(D); return D>b?-b+D*(c>0.?-1.:1.):-b-D; }
void air(float h,out vec3 sR,out float sM,out vec3 ext){ float r=exp(-h/8.),m=exp(-h/1.2); sR=bR*r; sM=bM*m; ext=sR+(bM+bA)*m+bO*max(0.,1.-abs(h-25.)/15.); }
vec3 lut(sampler2D t,vec3 p,vec3 s){ float r=length(p); return textureLod(t,vec2(.5+.5*dot(s,p/r),clamp((r-Rg)/(Rt-Rg),0.,1.)),0.).rgb; }
float phaseR(float c){ return 3./(16.*PI)*(1.+c*c); }
float phaseM(float c){ const float g=.8; float k=3./(8.*PI)*(1.-g*g)/(2.+g*g); return k*(1.+c*c)/pow(1.+g*g-2.*g*c,1.5); }
`
const VIEW = /* glsl */ `
vec2 viewUV(vec3 d){ float l=asin(clamp(d.y,-1.,1.)); return vec2(atan(d.z,d.x)/(2.*PI)+.5,.5+.5*sign(l)*sqrt(abs(l)/(PI*.5))); }
vec2 cloudUV(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(asin(clamp(d.y,0.,1.))/(PI*.5))); }
`
const wrapU = { wrapS: RepeatWrapping }

/** How much sunlight survives the air, for the light that falls on the city. */
function through(elevation) {
  const mu = Math.sin(elevation)
  const depth = [0, 0, 0]
  const r0 = 6360.2
  const b = r0 * mu
  const end = -b + Math.sqrt(b * b - r0 * r0 + 6460 * 6460)
  if (b < 0 && b * b - r0 * r0 + 6360 * 6360 > 0) return [0, 0, 0]
  for (let i = 0; i < 40; i++) {
    const t = ((i + 0.5) / 40) ** 2 * end
    const dt = (((i + 1) / 40) ** 2 - (i / 40) ** 2) * end
    const h = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t) - 6360
    const ray = Math.exp(-h / 8), mie = Math.exp(-h / 1.2) * 8.396e-3, oz = Math.max(0, 1 - Math.abs(h - 25) / 15)
    ;[5.802, 13.558, 33.1].forEach((v, k) => (depth[k] += dt * (v * 1e-3 * ray + mie + [0.65, 1.881, 0.085][k] * 1e-3 * oz)))
  }
  return depth.map((d) => Math.exp(-d))
}

export default class Sky {
  constructor(renderer, { clouds = 1536 } = {}) {
    this.renderer = renderer
    this.hour = -1
    this.cover = 0.52
    this.veil = 0 // how much of the sun a rain cloud hides
    this.sun = new Vector3()
    const size = [clouds, clouds / 4]
    this.trans = buffer(256, 64)
    this.multi = buffer(32, 32)
    this.view = buffer(256, 128, wrapU)
    this.panos = [0, 1, 2].map(() => buffer(...size, wrapU))
    this.env = buffer(512, 256, { ...wrapU, minFilter: LinearMipmapLinearFilter, generateMipmaps: true })
    this.irr = buffer(32, 16, wrapU)
    this.noise = new WebGL3DRenderTarget(64, 64, 64)
    Object.assign(this.noise.texture, { minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping })

    const air = { tT: { value: this.trans.texture }, tM: { value: this.multi.texture }, sun: { value: this.sun } }
    const T = pass(`${AIR}
void main(){ float mu=2.*uv.x-1.,r=mix(Rg+.001,Rt,uv.y); vec3 o=vec3(0,r,0),d=vec3(0,mu,-sqrt(1.-mu*mu));
 if(hit(o,d,Rg)>0.){ gl_FragColor=vec4(0,0,0,1); return; }
 float e=hit(o,d,Rt),t=0.; vec3 k=vec3(0.),sR,ext; float sM; for(int i=0;i<40;i++){ float n=(float(i)+.3)/40.*e,dt=n-t; t=n; air(length(o+d*t)-Rg,sR,sM,ext); k+=dt*ext; }
 gl_FragColor=vec4(exp(-k),1.); }`, air)
    const M = pass(`${AIR}
void main(){ float mu=2.*uv.x-1.,r=mix(Rg+.01,Rt,uv.y); vec3 o=vec3(0,r,0),s=normalize(vec3(0,mu,-sqrt(1.-mu*mu))),L=vec3(0.),F=vec3(0.);
 for(int i=0;i<8;i++) for(int j=0;j<8;j++){ float th=PI*(float(i)+.5)/8.,ph=acos(clamp(1.-2.*(float(j)+.5)/8.,-1.,1.)); vec3 d=vec3(sin(ph)*sin(th),cos(ph),sin(ph)*cos(th));
  float g=hit(o,d,Rg),e=g>0.?g:hit(o,d,Rt),t=0.,c=dot(d,s); vec3 tr=vec3(1.),l=vec3(0.),f=vec3(0.),sR,ext; float sM;
  for(int k=0;k<20;k++){ float n=(float(k)+.3)/20.*e,dt=n-t; t=n; vec3 p=o+d*t; air(length(p)-Rg,sR,sM,ext); vec3 st=exp(-dt*ext),sc=sR+sM; f+=tr*(sc-sc*st)/ext;
   vec3 q=(sR*phaseR(-c)+sM*phaseM(c))*lut(tT,p,s); l+=tr*(q-q*st)/ext; tr*=st; }
  if(g>0.){ vec3 p=o+d*g; if(dot(o,s)>0.) l+=tr*.3/PI*max(dot(normalize(p),s),0.)*lut(tT,normalize(p)*Rg,s); }
  F+=f/64.; L+=l/64.; }
 gl_FragColor=vec4(L/(1.-F),1.); }`, air)
    const N = pass(`${NOISE} uniform float z;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float worley(vec3 p,float f){ p*=f; vec3 i=floor(p),w=fract(p); float d=1.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int k=-1;k<2;k++){ vec3 o=vec3(x,y,k),r=o+h3(mod(i+o,f)+f)-w; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
float grad(vec3 i,vec3 w,vec3 o,float f){ return dot(h3(mod(i+o,f)+f*3.)*2.-1.,w-o); }
float perlin(vec3 p,float f){ p*=f; vec3 i=floor(p),w=fract(p),s=w*w*w*(w*(w*6.-15.)+10.);
 return mix(mix(mix(grad(i,w,vec3(0,0,0),f),grad(i,w,vec3(1,0,0),f),s.x),mix(grad(i,w,vec3(0,1,0),f),grad(i,w,vec3(1,1,0),f),s.x),s.y),mix(mix(grad(i,w,vec3(0,0,1),f),grad(i,w,vec3(1,0,1),f),s.x),mix(grad(i,w,vec3(0,1,1),f),grad(i,w,vec3(1,1,1),f),s.x),s.y),s.z); }
void main(){ vec3 p=vec3(uv,z); float n=0.,a=.5; float f=4.; for(int i=0;i<4;i++){ n+=a*perlin(p,f); f*=2.; a*=.5; } n=clamp(n*.9+.5,0.,1.);
 float w=worley(p,4.)*.6+worley(p,8.)*.28+worley(p,16.)*.12,d=worley(p,8.)*.55+worley(p,16.)*.3+worley(p,32.)*.15;
 gl_FragColor=vec4(clamp((n-(1.-w)*.55)/(1.-(1.-w)*.55),0.,1.),d,n,1.); }`, { z: { value: 0 } })
    this.V = pass(`${AIR}
void main(){ float l=2.*uv.y-1.; l=sign(l)*l*l*PI*.5; float a=(uv.x-.5)*2.*PI; vec3 d=vec3(cos(l)*cos(a),sin(l),cos(l)*sin(a)),o=vec3(0,Rg+.2,0);
 float g=hit(o,d,Rg),e=g>0.?g:hit(o,d,Rt),t=0.,c=dot(d,sun); vec3 tr=vec3(1.),L=vec3(0.),sR,ext; float sM,pR=phaseR(c),pM=phaseM(c);
 for(int i=0;i<36;i++){ float n=pow((float(i)+.5)/36.,1.6)*e,dt=n-t; t=n; vec3 p=o+d*t; air(length(p)-Rg,sR,sM,ext); vec3 st=exp(-dt*ext),T=lut(tT,p,sun),m=lut(tM,p,sun);
  vec3 q=sR*(pR*T+m)+sM*(pM*T+m); L+=tr*(q-q*st)/ext; tr*=st; }
 gl_FragColor=vec4(L*${SUNLIGHT.toFixed(1)},1.); }`, air)
    this.C = pass(`${AIR}${VIEW}${NOISE}
uniform sampler3D n3; uniform sampler2D tV; uniform float time,cover,glow; uniform vec3 moon,moonCol;
float dens(vec3 p,float h,bool fine){
 vec2 w=p.xz*.075+vec2(3.7,8.1)+vec2(time*.0011,time*.0004); float c=fbm(w)*.75+fbm(w*3.1+7.)*.35; c=clamp((c-(1.-cover))*3.2,0.,1.); if(c<=0.) return 0.;
 vec3 q=p+vec3(time*.012,0.,time*.004); float b=textureLod(n3,q*vec3(.092,.14,.092),0.).r;
 float g=smoothstep(0.,.12,h)*smoothstep(1.,.35,h)*c; float d=b-(1.-g*.86); if(d<=0.) return 0.;
 if(fine){ float e=textureLod(n3,q*.47+vec3(0.,-time*.006,0.),0.).g; d-=(1.-e)*.23*(1.-g*.4); }
 return max(d,0.)*3.6; }
void main(){ float el=uv.y*uv.y*PI*.5+.004,a=(uv.x-.5)*2.*PI; vec3 d=vec3(cos(el)*cos(a),sin(el),cos(el)*sin(a)),o=vec3(0,Rg+.05,0);
 float t0=hit(o,d,Rg+1.5),t1=hit(o,d,Rg+3.7); float far=min(t1,t0+26.); const int N=44; float st=(far-t0)/float(N),t=t0+st*hash2(gl_FragCoord.xy);
 vec3 key=sun.y>-.05?sun:moon; float c=dot(d,key); vec3 col=vec3(0.); float tr=1.;
 vec3 E=sun.y>-.05?lut(tT,vec3(0,Rg+2.6,0),sun)*${SUNLIGHT.toFixed(1)}:moonCol; vec3 up=textureLod(tV,vec2(.25,.93),0.).rgb*.55+textureLod(tV,vec2(.75,.8),0.).rgb*.45;
 float near=0.,wsum=0.;
 for(int i=0;i<N;i++){ vec3 p=o+d*t; float h=(length(p)-Rg-1.5)/2.2; float k=dens(p,h,true);
  if(k>0.){ float tau=0.,s=.09; vec3 q=p; for(int j=0;j<5;j++){ q+=key*s; float hh=(length(q)-Rg-1.5)/2.2; if(hh<1.) tau+=dens(q,hh,j<2)*s; s*=1.75; } tau*=9.;
   vec3 L=vec3(0.); float A=1.,B=1.,Cg=1.; for(int m=0;m<3;m++){ float g=.72*Cg,ph=mix((1.-g*g)/pow(1.+g*g-2.*g*c,1.5),(1.-.04)/pow(1.04+.4*Cg*c,1.5),.45)/(4.*PI); L+=E*A*ph*exp(-tau*B); A*=.55; B*=.32; Cg*=.45; }
   L*=1.-.65*exp(-k*st*26.); L+=up*(.55+.45*h)*1.05+vec3(1.,.52,.23)*glow*(1.-h)*.6;
   float s1=exp(-k*st*9.); col+=tr*(1.-s1)*L; near+=tr*(1.-s1)*t; wsum+=tr*(1.-s1); tr*=s1; if(tr<.01) break; }
  t+=st; }
 float dist=wsum>0.?near/wsum:t0; float haze=1.-exp(-dist*.021); vec3 sky=textureLod(tV,viewUV(d),0.).rgb; col=mix(col,sky*(1.-tr),haze);
 float fade=smoothstep(.004,.03,el); gl_FragColor=vec4(col*fade,mix(1.,tr,fade)); }`,
    { ...air, tV: { value: this.view.texture }, n3: { value: this.noise.texture }, time: { value: 0 }, cover: { value: 0 }, glow: { value: 0 }, moon: { value: new Vector3(0.32, 0.6, 0.55).normalize() }, moonCol: { value: new Color(0.05, 0.07, 0.11) } })
    const look = { tV: { value: this.view.texture }, tA: { value: null }, tB: { value: null }, mixAB: { value: 0 }, glow: { value: 0 } }
    const LOOK = /* glsl */ `uniform sampler2D tV,tA,tB; uniform float mixAB,glow;
vec4 clouds(vec3 d){ vec2 c=cloudUV(d); return mix(textureLod(tA,c,0.),textureLod(tB,c,0.),mixAB); }
vec3 air(vec3 d){ vec3 c=textureLod(tV,viewUV(d),0.).rgb+vec3(.0012,.002,.0042); return c+glow*(vec3(.1,.2,.46)*(.5+.5*exp(-max(d.y,0.)*2.2))+vec3(1.,.5,.24)*exp(-max(d.y,0.)*6.5)*.9); }`
    this.E = pass(`#define PI 3.14159265359
${VIEW}${LOOK} uniform vec3 ground;
void main(){ float l=(uv.y-.5)*PI,a=(uv.x-.5)*2.*PI; vec3 d=vec3(cos(l)*cos(a),sin(l),cos(l)*sin(a));
 vec3 c; if(d.y>0.){ vec4 k=clouds(d); c=air(d)*k.a+k.rgb; } else c=mix(air(vec3(d.x,.002,d.z)),ground,smoothstep(0.,-.08,d.y)); gl_FragColor=vec4(min(c,vec3(60.)),1.); }`, { ...look, ground: { value: new Color() } })
    this.I = pass(`#define PI 3.14159265359
uniform sampler2D e; void main(){ float l=(uv.y-.5)*PI,a=(uv.x-.5)*2.*PI; vec3 n=vec3(cos(l)*cos(a),sin(l),cos(l)*sin(a)),s=vec3(0.);
 for(int y=0;y<16;y++) for(int x=0;x<32;x++){ vec2 q=(vec2(x,y)+.5)/vec2(32.,16.); float m=(q.y-.5)*PI,b=(q.x-.5)*2.*PI; vec3 d=vec3(cos(m)*cos(b),sin(m),cos(m)*sin(b));
  s+=textureLod(e,q,4.).rgb*max(dot(n,d),0.)*cos(m); } gl_FragColor=vec4(s*(2.*PI/32.)*(PI/16.),1.); }`, { e: { value: this.env.texture } })
    this.look = look

    T.draw(renderer, this.trans)
    M.draw(renderer, this.multi)
    for (let i = 0; i < 64; i++) {
      N.uniforms.z.value = (i + 0.5) / 64
      N.draw(renderer, this.noise, i)
    }
    ;[T, M, N].forEach((p) => p.dispose())

    // The dome itself: air, clouds, sun, moon and stars at full screen resolution.
    this.dome = new Mesh(
      new SphereGeometry(1, 48, 24),
      unlit({
        name: "sky",
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { ...look, sunDir: { value: this.sun }, sunDisc: { value: new Color() }, moon: this.C.uniforms.moon },
        vertex: "wp=vec4(cameraPosition+p*4000.,1.);",
        clip: "gl_Position.z=gl_Position.w*.999999;", // always in reach, however short-sighted the camera
        head: `${VIEW}${LOOK} uniform vec3 sunDir,sunDisc,moon;`,
        fragment: /* glsl */ `
vec3 d=-V; vec3 q=normalize(vec3(d.x,max(d.y,.0),d.z)); vec4 k=clouds(q); c=air(q);
float m=dot(d,sunDir),r=acos(clamp(m,-1.,1.)); float disc=smoothstep(.0125,.0112,r)*smoothstep(.06,.5,k.a); c+=sunDisc*disc*(.35+.65*sqrt(max(1.-r*r/.000156,0.)))*step(0.,d.y+.01);
c+=sunDisc*.0026*exp(-r*26.)*step(-.02,d.y);
if(uNight>.02&&d.y>0.){ vec3 g=d*190.; vec3 i=floor(g); vec2 h=hash22(i.xy+i.z*57.3); vec3 f=fract(g)-.5; float st=step(.984,h.x)*smoothstep(.2,.0,length(f-(vec3(h,hash1(h.x*91.))-.5)*.5));
 c+=st*uNight*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h.y)*.22*(.7+.3*sin(uTime*3.+h.y*60.))*smoothstep(.02,.25,d.y);
 float mr=length(cross(d,moon)); if(dot(d,moon)>0.&&mr<.03){ vec2 mp=(d.xz-moon.xz)*40.; float cr=fbm(mp*2.3+3.)*.6+fbm(mp*6.)*.3; c=mix(c,vec3(1.,.97,.9)*(.55+.5*cr)*1.1,smoothstep(.022,.0205,mr)*uNight); }
 c+=vec3(.6,.7,.95)*.05*exp(-mr*16.)*step(0.,dot(d,moon))*uNight; }
c=c*k.a+k.rgb;`,
      }),
    )
    this.dome.frustumCulled = false
    this.dome.renderOrder = 10 // after solid things, so hidden sky costs nothing
    this.tile = 0
    this.order = [0, 1, 2] // shown before, shown now, being drawn
  }

  /** Moves the sun. `hour` is 0..24; the light, haze and clouds all follow. */
  setTime(hour) {
    this.hour = hour
    const a = ((hour - 6) / 12) * Math.PI
    this.sun.set(Math.cos(a), Math.sin(a) * 0.9, 0.42 + Math.max(0, Math.sin(a)) * 0.25).normalize()
    const elevation = Math.asin(this.sun.y)
    const night = 1 - MathUtils.smoothstep(this.sun.y, -0.075, 0.06)
    const [r, g, b] = through(Math.max(elevation, -0.012))
    const day = MathUtils.smoothstep(this.sun.y, -0.03, 0.02)
    const moon = 1 - MathUtils.smoothstep(this.sun.y, -0.16, -0.05)
    G.uNight.value = night
    const clear = 1 - this.veil * 0.86
    if (moon > 0) {
      G.uSun.value.copy(this.C.uniforms.moon.value)
      G.uSunCol.value.setRGB(0.19 * moon, 0.26 * moon, 0.42 * moon).multiplyScalar(clear)
    } else {
      G.uSun.value.copy(this.sun)
      G.uSunCol.value.setRGB(r * SUNLIGHT * day, g * SUNLIGHT * day, b * SUNLIGHT * day).multiplyScalar(clear)
    }
    this.dome.material.uniforms.sunDisc.value.setRGB(r, g, b).multiplyScalar(SUNLIGHT * 55 * clear)
    this.look.glow.value = this.C.uniforms.glow.value = 0.05 * night
    this.C.uniforms.cover.value = this.cover
    this.V.draw(this.renderer, this.view)
    this.dirty = true
  }

  /** Draws every cloud tile at once. Used while loading and after a jump in time. */
  settle() {
    if (!this.table) {
      const { hour } = this
      this.measure()
      this.setTime(hour)
    }
    for (let i = 0; i < 2; i++) {
      this.C.uniforms.time.value = G.uTime.value
      const target = this.panos[this.order[2]]
      target.scissorTest = false
      this.C.draw(this.renderer, target)
      this.swap()
    }
    this.light()
  }

  swap() {
    this.order.push(this.order.shift())
    this.look.tA.value = this.panos[this.order[0]].texture
    this.look.tB.value = this.panos[this.order[1]].texture
    this.look.mixAB.value = 0
    this.tile = 0
  }

  /** Refreshes the light the sky throws on the city. */
  light() {
    const { renderer } = this
    this.E.draw(renderer, this.env)
    this.I.draw(renderer, this.irr)
    this.spread()
    renderer.setRenderTarget(null)
    G.uEnv.value = this.env.texture
    G.uIrr.value = this.irr.texture
    this.dirty = false
  }

  /**
   * Measures once how bright a clear sky is for every height of the sun. Reading that back while driving
   * would make the processor wait for the graphics chip and the picture would stutter.
   */
  measure() {
    const { renderer, look } = this, px = new Float32Array(4), P = pass("uniform sampler2D i; void main(){ gl_FragColor=textureLod(i,vec2(.5,.97),0.); }", { i: { value: this.irr.texture } }), one = buffer(1, 1), gl = renderer.getContext()
    look.tA.value = look.tB.value = black
    this.table = [12, 14, 15.5, 16.5, 17, 17.3, 17.6, 17.8, 18, 18.2, 18.4, 18.7, 19.2, 20, 24].map((hour) => {
      this.setTime(hour)
      this.E.draw(renderer, this.env)
      this.I.draw(renderer, this.irr)
      P.draw(renderer, one)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px) // three would ask for half floats here, which not every browser hands over
      return [this.sun.y, px[0], px[1], px[2]]
    })
    one.dispose()
    P.dispose()
  }

  /** What streets and walls throw back, from the light that falls on them. */
  spread() {
    const { table } = this, i = Math.max(1, table.findIndex(([y]) => y <= this.sun.y)), [a, b] = [table[i - 1], table[i]], t = MathUtils.clamp((a[0] - this.sun.y) / (a[0] - b[0]), 0, 1)
    const px = [1, 2, 3].map((k) => MathUtils.lerp(a[k], b[k], t) * (1 - 0.35 * this.veil))
    const sun = G.uSunCol.value, y = Math.max(G.uSun.value.y, 0), n = G.uNight.value
    const hit = y * 0.55 + 0.3 * Math.sqrt(1 - y * y) // a high sun lights the streets, a low one the walls
    G.uBounce.value.setRGB(...[sun.r, sun.g, sun.b].map((v, i) => 0.17 * (v * hit + px[i] * 1.2) + [0.05, 0.034, 0.02][i] * n))
    this.E.uniforms.ground.value.copy(G.uBounce.value).multiplyScalar(0.32)
    this.ambient = px[0] * 0.21 + px[1] * 0.72 + px[2] * 0.07 // light from the whole sky on flat ground
  }

  /** One small piece of cloud each frame, so the sky never costs a slow frame. */
  update() {
    const tiles = 48, target = this.panos[this.order[2]]
    if (this.tile === 0) this.C.uniforms.time.value = G.uTime.value
    // Rounded up, or the pixels between two tiles would never be redrawn and show as old lines in the clouds.
    const cols = 8, rows = tiles / cols, w = Math.ceil(target.width / cols), h = Math.ceil(target.height / rows)
    target.scissorTest = true
    target.scissor.set((this.tile % cols) * w, Math.floor(this.tile / cols) * h, w, h)
    this.C.draw(this.renderer, target)
    this.tile++
    this.look.mixAB.value = this.tile / tiles
    if (this.tile === tiles) {
      this.swap()
      this.light()
    } else if (this.dirty && this.tile % 12 === 0) this.light()
  }

  dispose() {
    ;[this.trans, this.multi, this.view, ...this.panos, this.env, this.irr, this.noise].forEach((t) => t.dispose())
    ;[this.V, this.C, this.E, this.I].forEach((p) => p.dispose())
    this.dome.geometry.dispose()
    this.dome.material.dispose()
  }
}
