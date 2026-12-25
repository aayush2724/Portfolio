import { Vector3, Vector4 } from "three"

// What the road does to a car. Every body darkens towards the tarmac it stands on. The ones people drive also
// crumple and lose paint where they were hit, gather dust off the road and carry beads of rain.

/** The most dents one car shows. After that the shallowest makes room. */
const MANY = 8, DEEPEST = 0.19

const BEND = /* glsl */ `
#define DENTS ${MANY}
uniform vec4 uDent[DENTS]; uniform vec3 uPush[DENTS]; uniform float uDents; varying float vDent;
// How far, and which way, the metal has moved at a point of the car.
vec3 bent(vec3 q,out float deep){
  vec3 d=vec3(0.); deep=0.;
  for(int i=0;i<DENTS;i++){
    if(float(i)>=uDents) break;
    float far=length(uPush[i]); vec3 dir=abs(uPush[i])/far,r=(q-uDent[i].xyz)*(1.-.5*dir.zyx); // wider than it is deep
    float k=exp(-dot(r,r)*uDent[i].w); if(k<.01) continue;
    k*=.45+.95*abs(2.*vnoise(vec2(q.y*5.5+float(i)*3.7,(q.x+q.z)*4.2))-1.); // creased, not round
    d+=uPush[i]*k; deep+=far*k;
  }
  return d;
}
void crumple(inout vec3 p,inout vec3 n){
  vDent=0.; if(uDents<.5) return;
  float o; vec3 m=bent(p,vDent); if(vDent<.001) return;
  const float e=.03; vec3 a=(bent(p+vec3(e,0.,0.),o)-m)/e,b=(bent(p+vec3(0.,e,0.),o)-m)/e,c=(bent(p+vec3(0.,0.,e),o)-m)/e;
  mat3 J=mat3(vec3(1.,0.,0.)+a,vec3(0.,1.,0.)+b,vec3(0.,0.,1.)+c); if(determinant(J)>.15) n=normalize(transpose(inverse(J))*n);
  p+=m;
}
`
const SHADE = /* glsl */ `
// Half of what the side of a car sees is the road, and close to the ground that is the car's own shadow.
s.ao*=1.-(.5-.5*s.N.y)*(1.-smoothstep(.1,1.05,vQ.y))*.85;
// Street lamps hang overhead, so at night the sides and tail get less light than the roof.
s.ao*=mix(1.,.42+.85*saturate(s.N.y*.62+.38),uNight);
// Lamps are rows of small lights once you are close enough to tell.
float led=cos(vQ.x*430.); led*=led; s.emit*=mix(.5+.9*led*led,.84,smoothstep(.7,2.4,fwidth(vQ.x)*430.));
if(s.emit.r>4.*s.emit.g) s.emit*=vec3(.8,.25,.25); // a deeper red, which stays red when it glares
`
const WEAR = /* glsl */ `
{
  float rise=0.,hurt=smoothstep(.008,.07,vDent); vec2 flat2=abs(n.y)>.6?vQ.xz:abs(n.x)>.6?vQ.zy:vQ.xy;
  if(uDust>.01){
    float mud=min(1.,uDust*1.5)*smoothstep(1.05,.2,vQ.y+vnoise(vQ.zy*6.)*.5-.25)*(.5+.5*fbm(flat2*24.))*(1.-min(1.,l.r+l.g)*.6);
    s.alb=mix(s.alb,vec3(.19,.14,.095),mud); s.rough=mix(s.rough,.92,mud); s.coat*=1.-mud; s.metal*=1.-mud; s.emit*=1.-.5*mud;
  }
  if(hurt>.01){
    // Scratches run along the car, never quite level, and gather where it was hit hardest.
    float scuff=fbm(flat2*11.),drag=vnoise(vec2(flat2.x*2.1,flat2.y*210.+flat2.x*(12.+9.*vnoise(flat2*1.7))));
    float bare=max(smoothstep(.72,.8,drag)*smoothstep(.42,.6,scuff+vDent),smoothstep(.55,.62,scuff)*smoothstep(.06,.14,vDent))*hurt*(1.-k.g)*(1.-k.r*.7);
    s.alb=mix(s.alb,mix(vec3(.24,.245,.25),vec3(.04,.038,.036),smoothstep(.58,.7,scuff)),bare); s.rough=mix(s.rough,.55,bare); s.coat*=1.-bare; s.metal=mix(s.metal,.35,bare);
    rise+=hurt*.004*fbm(flat2*17.);
    // Glass cracks in a web, and lamps go out.
    vec2 g=flat2*11.,i=floor(g); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 c=i+vec2(x,y); float d=length(c+hash22(c)-g); if(d<a){ b=a; a=d; } else b=min(b,d); }
    float crack=k.g*smoothstep(.02,.05,vDent)*(1.-smoothstep(.012,.05,b-a)); s.alb=mix(s.alb,vec3(.55),crack); s.rough=mix(s.rough,.6,crack);
    s.emit*=1.-smoothstep(.035,.07,vDent);
  }
  if(uRain>.05){
    vec2 g=flat2*46.; float px=length(fwidth(g));
    if(px<1.3){ vec2 i=floor(g); vec3 r=hash32(i+floor(uTime*.3+hash2(i))*19.); float size=.12+.3*r.z*r.z; vec2 d=fract(g)-.5-(r.xy-.5)*(1.-2.*size); rise+=sqrt(max(size*size-dot(d,d),0.))*.016*uRain*step(.35,r.x+r.y*.5)*(1.-smoothstep(.7,1.3,px)); }
  }
  vec3 u=dFdx(P),v=dFdy(P),a=cross(v,s.N),b=cross(s.N,u); vec2 slope=vec2(dFdx(rise),dFdy(rise)); float area=dot(u,a);
  if(dot(slope,slope)>0.&&abs(area)>1e-12) s.N=normalize(abs(area)*s.N-sign(area)*(slope.x*a+slope.y*b));
}
`

const before = (text, spot, more) => text.replace(spot, more + spot)

/** Lets a material follow the dents of one car. */
export function dented(m, marks) {
  Object.assign(m.uniforms, marks.uniforms)
  m.vertexShader = before(before(m.vertexShader, "void main(){", BEND), "vec4 wp=world", "crumple(p,n); ")
  return m
}
/** Finishes any car paint. Only cars with `marks` can be damaged. */
export function worn(m, marks) {
  m.fragmentShader = before(m.fragmentShader, "vec3 col=lit(s,P,V);", SHADE + (marks ? WEAR : ""))
  if (!marks) return m
  m.fragmentShader = before(m.fragmentShader, "void main(){", "varying float vDent; uniform float uDust;\n")
  return dented(m, marks)
}

/** The dents and the dust on one car. */
export class Marks {
  constructor() {
    this.list = []
    this.uniforms = {
      uDent: { value: Array.from({ length: MANY }, () => new Vector4()) }, // where, and how tight
      uPush: { value: Array.from({ length: MANY }, () => new Vector3(0, 0, 1)) },
      uDents: { value: 0 },
      uDust: { value: 0 },
    }
  }

  /** One of the car's `hits` from vehicle.js. A light touch leaves nothing, a long scrape only scratches. */
  hit(car, { x, z, nx, nz, force, slide = 0 }) {
    const deep = Math.max(Math.min(DEEPEST, (force - 1.6) * 0.013), slide > 6 && force > 0.3 ? 0.012 : 0)
    if (!(deep > 0)) return
    const s = Math.sin(car.angle), c = Math.cos(car.angle), dx = x - car.x, dz = z - car.z
    const at = new Vector3(dz * s - dx * c, 0.42 + Math.random() * 0.22, -dx * s - dz * c), push = new Vector3(nz * s - nx * c, 0, -nx * s - nz * c)
    const old = this.list.find((d) => d.at.distanceTo(at) < 0.42 && d.push.dot(push) > 0.5)
    if (old) {
      if (deep <= old.deep * 0.3) return
      old.deep = Math.min(DEEPEST, old.deep + deep * 0.45)
      old.push.add(push).normalize()
    } else this.list.push({ at, push, deep })
    if (this.list.length > MANY) this.list.sort((a, b) => b.deep - a.deep).pop()
    this.show()
  }

  show() {
    const { uDent, uPush, uDents } = this.uniforms
    this.list.forEach(({ at, push, deep }, i) => {
      const wide = 0.18 + deep * 1.35
      uDent.value[i].set(at.x, at.y, at.z, 0.5 / (wide * wide))
      uPush.value[i].copy(push).multiplyScalar(deep)
    })
    uDents.value = this.list.length
  }

  /** Off the road it gathers, and rain takes it away. */
  dust(amount) {
    const { uDust } = this.uniforms
    uDust.value = Math.min(0.8, Math.max(0, uDust.value + amount))
  }

  mend() {
    this.list.length = this.uniforms.uDents.value = this.uniforms.uDust.value = 0
  }
}
