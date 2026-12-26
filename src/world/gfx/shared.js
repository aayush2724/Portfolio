import {
  Color, DataTexture, DepthTexture, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, ShaderMaterial, UnsignedIntType,
  Vector2, Vector3, Vector4, WebGLRenderTarget,
} from "three"

const blank = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
blank.needsUpdate = true
const black = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
black.needsUpdate = true
export { blank, black }

const u = (value) => ({ value })
/** Uniforms every material shares. Setting one here updates the whole world. */
export const G = {
  uTime: u(0),
  uFrame: u(0),
  uRes: u(new Vector2(1, 1)),
  uLite: u(0), // 1 while drawing reflections: shaders skip fine detail
  uSun: u(new Vector3(0, 1, 0)), // towards the sun, or the moon at night
  uSunCol: u(new Color(1, 1, 1)),
  uEnv: u(black), // sky panorama with mips
  uIrr: u(black), // the light that panorama throws on a surface
  uBounce: u(new Color(0, 0, 0)), // light thrown back by streets and walls
  uFog: u(new Vector4(0.0006, 0.012, 0, 0)), // density, height falloff
  uNight: u(0), // 0 day .. 1 lamps on
  uWet: u(0),
  uRain: u(0),
  uSh0: u(null),
  uSh1: u(null),
  uSh2: u(null),
  uShM: u([new Matrix4(), new Matrix4(), new Matrix4()]),
  uShBias: u(new Vector3(0.02, 0.06, 0.25)), // how far along the normal each cascade looks, in metres
  uOpen: u(blank), // r: how much sky a street sees, g: height of the buildings around it
  uLamp: u(black), // light from street lamps, signs and shop windows, seen from above
  uMap: u(new Vector4(-800, -800, 1 / 1600, 1 / 1600)), // the square both maps cover
  uHeadPos: u(new Vector3()),
  uHeadDir: u(new Vector3(0, 0, -1)),
  uHead: u(0),
  uTail: u(0),
  uStage: u(new Vector4(0, 0, 0, 0)), // the lookout's own lamps: middle and radius, 0 when far away
  uStageCol: u(new Color(0, 0, 0)),
  uColor: u(null), // painted surfaces, see surfaces.js
  uRelief: u(null),
  uReflect: u(black),
  uCube: u(null), // what the player's car sees around it
  uCubeAt: u(new Vector4(0, 0, 0, 0)), // where that was taken, and w = 1 when it is ready
  uReflectOn: u(0),
  uReflectY: u(0), // height of the mirrored surface
  uReflectM: u(new Matrix4()), // where the camera looked when the mirror was drawn
}

export const NOISE = /* glsl */ `
float hash1(float n){ return fract(sin(n)*43758.5453); }
float hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 hash32(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.; a*=.5; } return s; }
`

const COMMON = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2DArray;
#define PI 3.14159265359
#define saturate(x) clamp(x,0.,1.)
uniform float uTime,uFrame,uLite,uNight,uWet,uRain,uHead,uTail,uReflectOn,uReflectY;
uniform vec2 uRes;
uniform vec3 uSun,uSunCol,uBounce,uHeadPos,uHeadDir,uShBias;
uniform vec4 uFog,uMap,uStage; uniform vec3 uStageCol;
uniform sampler2D uEnv,uIrr,uOpen,uLamp,uReflect;
uniform samplerCube uCube; uniform vec4 uCubeAt;
uniform sampler2DShadow uSh0,uSh1,uSh2;
uniform mat4 uShM[3],uReflectM;
${NOISE}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p+5.588238*mod(uFrame,64.),vec2(.06711056,.00583715)))); }
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec2 envUV(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, asin(clamp(d.y,-1.,1.))*.31830989+.5); }
vec3 envAt(vec3 d,float lod){ return textureLod(uEnv,envUV(d),lod).rgb; }
// The mirror is drawn every other frame, so the picture is looked up by direction: turning the camera does not shift it.
vec3 mirrored(vec3 P,vec2 bend){ vec4 h=uReflectM*vec4(P-cameraPosition,0.); return textureLod(uReflect,clamp(h.xy/h.w*.5+.5+bend,.002,.998),0.).rgb; }

float tap(sampler2DShadow m,vec3 c,vec2 r,float a){
  // Keep the filter radius in shadow texels across all three graphics levels.
  float resolution=float(textureSize(m,0).x);
  r/=resolution;
  if(resolution<1024. || uLite>.5) return texture(m,c);
  float s=0.; mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec2 t0=rot*vec2(.35,0.),t1=rot*vec2(-.45,.41),t2=rot*vec2(.07,-.79),t3=rot*vec2(.56,.73);
  s+=texture(m,vec3(c.xy+t0*r,c.z))+texture(m,vec3(c.xy+t1*r,c.z));
  s+=texture(m,vec3(c.xy+t2*r,c.z))+texture(m,vec3(c.xy+t3*r,c.z));
  return s*.25;
}
float sunShadow(vec3 P,vec3 N){
  float a=ign(gl_FragCoord.xy)*6.2831853;
  vec3 c=(uShM[0]*vec4(P+N*uShBias.x,1.)).xyz;
  vec3 e=abs(c-.5);
  if(max(max(e.x,e.y),e.z)<.485) return tap(uSh0,c,vec2(1.6),a);
  c=(uShM[1]*vec4(P+N*uShBias.y,1.)).xyz; e=abs(c-.5);
  if(max(max(e.x,e.y),e.z)<.485) return tap(uSh1,c,vec2(1.4),a);
  c=(uShM[2]*vec4(P+N*uShBias.z,1.)).xyz; e=abs(c-.5);
  if(max(max(e.x,e.y),e.z)<.495) return tap(uSh2,c,vec2(1.2),a);
  return 1.;
}
// How much open sky a point sees. Between towers the street is darker than the roofs.
vec2 openAt(vec3 P){
  vec2 m=(P.xz-uMap.xy)*uMap.zw;
  if(any(lessThan(m,vec2(0.)))||any(greaterThan(m,vec2(1.)))) return vec2(1.,0.);
  vec2 o=textureLod(uOpen,m,0.).rg;
  return vec2(mix(o.r,1.,smoothstep(0.,1.,P.y/(o.g*200.+6.))),o.g*200.);
}
vec3 lampAt(vec3 P){
  if(uNight<.01) return vec3(0.);
  vec2 m=(P.xz-uMap.xy)*uMap.zw;
  if(any(lessThan(m,vec2(0.)))||any(greaterThan(m,vec2(1.)))) return vec3(0.);
  float high=P.z<-900.&&abs(P.x)<60.?0.:max(P.y-2.,0.); // the sign on the hill has its lamps up there with it
  return textureLod(uLamp,m,0.).rgb*uNight*exp(-high*.13);
}
// Soft light from above and from the hill side, for the terrace where cars are shown.
vec3 stageAt(vec3 P,vec3 N){
  if(uStage.w<=0.) return vec3(0.);
  vec3 d=(P-uStage.xyz)/uStage.w; float q=dot(d.xz,d.xz); if(q>1.||abs(d.y)>.6) return vec3(0.);
  return uStageCol*(1.-q)*(1.-q)*(.22+.78*saturate(dot(N,vec3(.36,.72,-.59))*.62+.38));
}
// The player's headlights: two soft beams with a sharp upper edge, like real low beams.
vec3 headlights(vec3 P,vec3 N){
  if(uHead<.01) return vec3(0.);
  vec3 d=P-uHeadPos; float r=length(d); if(r>95.||r<.05) return vec3(0.);
  vec3 l=d/r; vec3 side=normalize(cross(uHeadDir,vec3(0,1,0)));
  float f=dot(l,uHeadDir); if(f<.55) return vec3(0.);
  float x=dot(l,side)/f,y=l.y/f+.012;
  float offset=abs(x)-.12;
  float beam=exp(-x*x*7.)*(.55+.45*exp(-offset*offset*60.));
  beam*=smoothstep(.055,-.03,y)*(.35+.65*smoothstep(-.42,-.05,y));
  float a=beam/(1.+r*.09+r*r*.0042)*smoothstep(95.,60.,r)*smoothstep(.0,1.2,r);
  return vec3(1.,.95,.86)*a*uHead*max(dot(N,-l)*.85+.15,0.);
}
// Red light the tail lamps throw on the road just behind the car.
vec3 taillights(vec3 P){
  if(uTail<.01) return vec3(0.);
  vec3 d=P-uHeadPos; float along=-dot(d,uHeadDir)-4.6; if(along<0.||along>9.) return vec3(0.);
  float side=max(length(d.xz-uHeadDir.xz*dot(d.xz,uHeadDir.xz))-.8,0.); // the lamps are a bar as wide as the car
  return vec3(1.,.05,.03)*uTail*1.5*along*pow(along*along+side*side+.5,-1.25)*smoothstep(9.,5.,along);
}
vec3 fogged(vec3 c,vec3 P){
  vec3 d=P-cameraPosition; float dist=length(d); d/=dist;
  float h=d.y*uFog.y; float t=abs(h)*dist>1e-3?(1.-exp(-dist*h))/h:dist;
  float f=1.-exp(-uFog.x*exp(-uFog.y*max(cameraPosition.y,0.))*max(t,0.));
  vec3 sky=envAt(normalize(vec3(d.x,max(d.y,.015),d.z)),2.5);
  return mix(c,sky,f);
}
// sun hides direct light (a window deep in its frame); seen is a ready-made reflection with its strength in w.
struct Surf{ vec3 alb,N,emit,f0; float rough,metal,ao,coat,sun; vec4 seen; };
Surf surf(){ return Surf(vec3(.5),vec3(0,1,0),vec3(0.),vec3(.04),.8,0.,1.,0.,1.,vec4(0.)); }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float vis(float nl,float nv,float a){ float k=a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
vec3 envBRDF(vec3 f0,float rough,float nv){
  vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
  float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw;
  return f0*ab.x+ab.y;
}
// What a mirror would see: sky above the rooftops, the city below them.
vec3 mirror(vec3 R,float rough,vec3 P,vec2 open){
  if(uCubeAt.w>.5&&distance(P,uCubeAt.xyz)<4.2) return textureLod(uCube,R,rough*(1.7-.7*rough)*6.).rgb;
  float edge=clamp(1.-open.x,0.,.96);
  float col=atan(R.z,R.x)*9.,house=hash1(floor(col)),steps=(house-.5)*.22*edge;
  float k=smoothstep(-.06-rough*.5,.02+rough*.5,R.y-edge*.8-steps);
  vec3 sky=envAt(normalize(vec3(R.x,max(R.y,.0),R.z)),rough*(1.7-.7*rough)*7.);
  // The fronts across the street, each in its own stone, sunlit when they face the sun.
  vec3 town=uBounce*.45+uSunCol*max(-dot(R.xz,uSun.xz),0.)*(.03+.13*fract(house*7.3))*mix(vec3(1.,.78,.58),vec3(1.),fract(house*31.7))*(1.-uNight)*smoothstep(.35,.12,rough);
  return mix(town+lampAt(P)*.09,sky,k);
}
vec3 lit(Surf s,vec3 P,vec3 V){
  float nv=max(dot(s.N,V),1e-3);
  vec3 f0=mix(s.f0,s.alb,s.metal),dif=s.alb*(1.-s.metal);
  float a=max(s.rough*s.rough,.002);
  vec2 open=openAt(P);
  vec3 c=vec3(0.);
  float nl=dot(s.N,uSun);
  if(nl>0.&&s.sun>0.){
    float sh=sunShadow(P,s.N)*s.sun;
    if(sh>0.){
      vec3 H=normalize(uSun+V); float nh=max(dot(s.N,H),0.),vh=max(dot(V,H),0.);
      vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
      vec3 sp=F*min(ggx(nh,a)*vis(nl,nv,a),40.);
      vec3 l=(dif/PI*(1.-F)+sp)*nl;
      if(s.coat>0.){ float Fc=(.04+.96*pow(1.-vh,5.))*s.coat; l=l*(1.-Fc)+vec3(Fc*min(ggx(nh,.004)*vis(nl,nv,.004),220.))*nl; }
      c+=l*uSunCol*sh;
    }
  }
  vec3 irr=textureLod(uIrr,envUV(s.N),0.).rgb*open.x;
  irr+=uBounce*(.55-.45*s.N.y+.5*(1.-open.x));
  vec3 lamp=lampAt(P);
  irr+=lamp*(s.N.y*.42+.58)+stageAt(P,s.N);
  vec3 head=headlights(P,s.N)+taillights(P);
  c+=dif/PI*(irr*s.ao+head);
  vec3 R=reflect(-V,s.N);
  vec3 E=envBRDF(f0,s.rough,nv);
  float so=saturate(pow(nv+s.ao,exp2(-16.*s.rough-1.))-1.+s.ao);
  vec3 seen=s.seen.w<1.?mirror(R,s.rough,P,open):vec3(0.);
  c+=mix(seen,s.seen.rgb,s.seen.w)*E*so;
  c+=head*f0*.35*(1.-s.rough);
  return c+s.emit;
}
`

/** Shaders write HDR colour. This keeps a stray infinite or NaN pixel from spreading through the blur passes. */
const OUT = /* glsl */ `
vec4 finish(vec3 c,float a){ c=clamp(c,0.,300.); if(any(isnan(c))) c=vec3(0.); return vec4(c,a); }
`

/** Only the player's car mirrors the photographed street; on anything else its reach would show as a circle. */
const NO_CUBE = u(new Vector4(0, 0, 0, 0)) // w is 1 unless told otherwise

/**
 * A lit material. `vertex` can move `p` (local position) and `n` (normal) and fill varyings.
 * `fragment` fills Surf `s` from the varyings, `P` (world position) and `V` (towards the eye); `after` may change `col`.
 */
export function material({ name, vary = "", vertHead = "", vertex = "", head = "", fragment, after = "", uniforms = {}, defines = {}, ...options }) {
  return new ShaderMaterial({
    name,
    defines,
    uniforms: { ...G, uCubeAt: NO_CUBE, ...uniforms },
    vertexShader: /* glsl */ `
#define PI 3.14159265359
varying vec3 vP; varying vec3 vN;
uniform float uTime,uLite;
${vary}
${NOISE}
${vertHead}
void main(){
  vec3 p=position,n=normal; mat4 world=modelMatrix;
  #ifdef USE_INSTANCING
  world=modelMatrix*instanceMatrix;
  #endif
  ${vertex}
  vec4 wp=world*vec4(p,1.); vP=wp.xyz; vN=normalize(mat3(world)*n);
  gl_Position=projectionMatrix*viewMatrix*wp;
}`,
    fragmentShader: /* glsl */ `
${COMMON}
${OUT}
varying vec3 vP; varying vec3 vN;
${vary}
${head}
void main(){
  vec3 P=vP,V=normalize(cameraPosition-P); Surf s=surf(); s.N=normalize(vN); float alpha=1.;
  #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing) s.N=-s.N;
  #endif
  ${fragment}
  vec3 col=lit(s,P,V);
  ${after}
  gl_FragColor=finish(fogged(col,P),alpha);
}`,
    ...options,
  })
}

/** Same plumbing without lighting: sky, glows, particles. `fragment` sets `c` and `alpha`. */
export function unlit({ name, vary = "", vertHead = "", vertex = "", clip = "", head = "", fragment, fog = true, uniforms = {}, defines = {}, ...options }) {
  return new ShaderMaterial({
    name,
    defines,
    uniforms: { ...G, ...uniforms },
    vertexShader: /* glsl */ `
#define PI 3.14159265359
varying vec3 vP;
uniform float uTime,uLite,uNight,uRain;
${vary}
${NOISE}
${vertHead}
void main(){
  vec3 p=position; mat4 world=modelMatrix;
  #ifdef USE_INSTANCING
  world=modelMatrix*instanceMatrix;
  #endif
  vec4 wp; ${vertex || "wp=world*vec4(p,1.);"}
  vP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; ${clip}
}`,
    fragmentShader: /* glsl */ `
${COMMON}
${OUT}
varying vec3 vP;
${vary}
${head}
void main(){
  vec3 P=vP,V=normalize(cameraPosition-P),c=vec3(1.); float alpha=1.;
  ${fragment}
  gl_FragColor=finish(${fog ? "fogged(c,P)" : "c"},alpha);
}`,
    ...options,
  })
}

/** A shadow map the graphics chip can filter by itself. */
export function shadowTarget(size) {
  const target = new WebGLRenderTarget(size, size, { minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false })
  const depth = new DepthTexture(size, size, UnsignedIntType)
  depth.compareFunction = LessEqualCompare
  depth.minFilter = depth.magFilter = LinearFilter
  target.depthTexture = depth
  return target
}
