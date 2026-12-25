import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, WebGLArrayRenderTarget } from "three"
import { NOISE, G } from "./shared"
import { buffer, pass, warm } from "./pass"

/** Tileable noise. `per` is how many cells fit in one tile, so the edges always meet. */
const TILE = /* glsl */ `${NOISE}
float N(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 j=mod(i+1.,per); i=mod(i,per); float s=per*7.3;
  return mix(mix(hash2(i+s),hash2(vec2(j.x,i.y)+s),f.x),mix(hash2(vec2(i.x,j.y)+s),hash2(j+s),f.x),f.y); }
float N2(vec2 u,vec2 per,float seed){ vec2 p=u*per,i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 j=mod(i+1.,per); i=mod(i,per);
  return mix(mix(hash2(i+seed),hash2(vec2(j.x,i.y)+seed),f.x),mix(hash2(vec2(i.x,j.y)+seed),hash2(j+seed),f.x),f.y); }
float F(vec2 u,float per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*N(u*per,per); per*=2.; a*=.5; } return s*1.032; }
// Cells: x distance to the nearest point, y distance to the border, z random id.
vec3 V(vec2 u,float per){ vec2 p=u*per,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y),c=mod(i+o,per); vec2 r=o+hash22(c+per*3.1)*.86+.07-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=hash2(c+per*5.7); } else if(d<b) b=d; }
  a=sqrt(a); return vec3(a,sqrt(b)-a,id); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// Blades lying in eight directions. Turning by whole numbers keeps the edges of the tile meeting.
const vec2 LIE[8]=vec2[8](vec2(1,0),vec2(-1,2),vec2(1,1),vec2(-2,1),vec2(0,1),vec2(2,1),vec2(-1,1),vec2(1,2));
float blades(vec2 u){ float w=0.; for(int i=0;i<8;i++){ float k=float(i); vec2 d=LIE[i],q=vec2(dot(d,u),dot(vec2(-d.y,d.x),u))+.06*vec2(N2(u,vec2(6.),k),N2(u,vec2(6.),k+9.)),per=floor(vec2(11.,88.)/length(d)+.5);
  w=max(w,N2(q,per*2.,k*13.)*N2(q,per,k*7.+3.)*(1.25+.03*k)); } return w; }
float ridge(vec2 u,vec2 per,float seed){ float a=.5,s=0.; for(int i=0;i<4;i++){ vec2 p=u*per; vec2 k=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 j=mod(k+1.,per); k=mod(k,per);
  float n=mix(mix(hash2(k+seed),hash2(vec2(j.x,k.y)+seed),f.x),mix(hash2(vec2(k.x,j.y)+seed),hash2(j+seed),f.x),f.y); s+=a*(1.-abs(2.*n-1.)); per*=2.; a*=.5; seed+=9.; } return s; }
`
/**
 * Each recipe sets `c` (colour), `r` (roughness) and `h` (height, 0..1) at `u`, one tile being 0..1.
 * `m` is the tile size in metres and `d` how deep its relief is, in millimetres.
 */
const RECIPES = {
  asphalt: { m: 3.2, d: 5, glsl: `vec3 a=V(u,150.),b=V(u+.31,84.); float s=smoothstep(.5,.12,a.x)*step(.25,a.z),t=smoothstep(.46,.1,b.x)*step(.55,b.z); h=.35+.3*s*a.z+.35*t+.12*N(u*256.,256.);
    float g=F(u,5.); c=vec3(.062,.062,.066)*(.8+.45*g); c=mix(c,vec3(.17,.165,.16)*(.45+a.z),s*.55); c=mix(c,vec3(.24,.23,.215)*(.5+.7*b.z),t*.5); r=.93-.12*t;
    // Broken seams and the polished aggregate at their edges, baked once into the road.
    vec2 warp=vec2(F(u,8.),F(u+.37,8.))-.5;
    float seam=V(u+.045*warp,3.).y, wear=smoothstep(.48,.68,g+.12*warp.x);
    float crack=(1.-smoothstep(.002,.018,seam))*wear;
    h-=.32*crack; c*=1.-.64*crack; r-=.14*wear*(1.-crack); ` },
  concrete: { m: 4, d: 3, glsl: `float g=F(u,4.),k=F(u+.4,16.); vec3 p=V(u,44.); float pit=smoothstep(.16,.05,p.x)*step(.82,p.z); h=.6+.2*k-.5*pit+.1*N(u*256.,256.);
    c=vec3(.47,.46,.44)*(.72+.4*g+.16*(k-.5))*(1.-.4*pit); c*=.94+.12*N(u*200.,200.); r=.86+.08*k; ` },
  pavers: { m: 2.4, d: 7, glsl: `vec2 q=u*4.,i=floor(q),f=fract(q)-.5; float e=-box(f,vec2(.484),.03),j=smoothstep(.0,.016,e),v=hash2(i+3.); float g=F(u,6.),k=N(u*220.,220.); vec3 s=V(u,30.); float gum=smoothstep(.2,.16,s.x)*step(.93,s.z);
    h=j*(.72+.12*(v-.5)+.1*k)+.05*g; c=mix(vec3(.13,.125,.115),vec3(.44,.425,.4)*(.8+.24*v)*(.74+.42*g)*(.92+.16*k),j)*(1.-.35*gum); r=mix(.95,.8,j)-.1*gum; ` },
  brick: { m: 2, d: 9, glsl: `vec2 q=u*vec2(8.,26.); float row=floor(q.y); q.x+=mod(row,2.)*.5; vec2 i=vec2(mod(floor(q.x),8.),row),f=fract(q)-.5; float e=-box(f*vec2(.25,.077),vec2(.119,.0325),.006),j=smoothstep(-.001,.005,e),v=hash2(i+11.),w=hash2(i+47.); float g=F(u,8.),k=F(u+.2,40.);
    h=j*(.7+.18*v)+.22*k*j+.12*N(u*200.,200.); vec3 b=mix(vec3(.5,.42,.38),vec3(.62,.5,.45),v)*(.72+.5*k); b=mix(b,vec3(.3,.26,.26),step(.88,w)*.7); c=mix(vec3(.52,.5,.47)*(.7+.4*g),b,j)*(.86+.26*g); r=mix(.96,.82,j); ` },
  plaster: { m: 3.5, d: 3, glsl: `float g=F(u,3.),k=F(u+.7,30.),l=F(u+.1,90.); h=.5+.35*k+.25*l; c=vec3(.58)*(.84+.22*g)*(.95+.1*k); r=.9; ` },
  stone: { m: 3.2, d: 10, glsl: `vec2 q=u*vec2(4.,6.); float row=floor(q.y),o=hash1(row*3.7+1.)*.6; q.x+=o; float n=4.; vec2 i=vec2(mod(floor(q.x),n),row),f=fract(q); float e=min(min(f.x,1.-f.x)*.8,min(f.y,1.-f.y)*.533),j=smoothstep(.002,.012,e),v=hash2(i+5.); float g=F(u,5.),k=F(u+.6,36.);
    h=j*(.75+.1*v)+.16*k; c=vec3(.56,.54,.5)*(.82+.26*v)*(.74+.44*g)*(.92+.15*k); c=mix(vec3(.22,.21,.2),c,j); r=.8+.1*k; ` },
  metal: { m: 2, d: 26, glsl: `float w=u.x*10.,f=abs(fract(w)-.5)*2.; float s=smoothstep(.28,.62,f); h=s; float g=F(u*vec2(1.,1.),4.),k=ridge(u,vec2(40.,3.),4.); vec2 b=fract(u*vec2(10.,2.))-.5; float bolt=smoothstep(.05,.035,length(b*vec2(.2,1.)*5.)); h+=.2*bolt;
    float rust=smoothstep(.56,.8,g*.7+k*.34); c=mix(vec3(.55,.56,.57)*(.8+.3*g),vec3(.3,.16,.09)*(.7+.6*k),rust*.75); r=mix(.42,.9,rust)+.08*k; ` },
  roof: { m: 4, d: 7, glsl: `vec3 a=V(u,120.),b=V(u+.17,64.); float s=smoothstep(.52,.14,a.x),t=smoothstep(.5,.14,b.x)*step(.5,b.z); h=.2+.5*s*a.z+.4*t; float g=F(u,4.); c=mix(vec3(.12,.115,.11),vec3(.42,.4,.37)*(.4+a.z*.8),s*.8); c=mix(c,vec3(.5,.47,.42)*(.4+b.z*.6),t*.7)*(.62+.6*g); r=.95; ` },
  grass: { m: 3, d: 30, glsl: `float g=F(u,4.); h=clamp(blades(u)*1.4,0.,1.); vec3 lo=vec3(.035,.055,.015),hi=mix(vec3(.13,.21,.045),vec3(.26,.26,.09),smoothstep(.45,.8,g)); c=mix(lo,hi,h)*(.75+.5*g); r=.92; ` },
  sand: { m: 5, d: 16, glsl: `float g=F(u,3.),k=F(u+.3,60.); float wv=sin((u.y*22.+F(u+.5,4.)*3.2)*6.2831853)*.5+.5; h=.4*wv*smoothstep(.35,.6,g)+.35*k+.3*g; vec3 s=V(u,70.); float peb=smoothstep(.2,.1,s.x)*step(.95,s.z); c=vec3(.62,.51,.36)*(.78+.3*g)*(.9+.2*k)*(1.-.35*peb*s.y); h+=peb*.2; r=.96; ` },
  rock: { m: 9, d: 240, glsl: `vec2 w=u+vec2(F(u,4.),F(u+.5,4.))*.12; float a=ridge(w,vec2(3.,5.),2.),b=ridge(w+.3,vec2(9.,14.),8.); vec3 v=V(w,7.); h=.5*a+.25*b+.3*smoothstep(0.,.3,v.y)*v.z; float g=F(u,6.),k=F(u+.6,48.); c=mix(vec3(.23,.19,.155),vec3(.46,.4,.33),h*.8+.3*(g-.4))*(.72+.5*k); c=mix(c,vec3(.3,.25,.18),smoothstep(.55,.75,g)*.5); r=.94; ` },
  bark: { m: 1.6, d: 34, glsl: `vec2 w=u+vec2(F(u,5.),0.)*.05; float a=ridge(w,vec2(13.,3.),1.),k=F(u,40.); h=a*a*1.3+.1*k; c=mix(vec3(.07,.052,.04),vec3(.3,.235,.18),h)*(.7+.55*k); r=.95; ` },
  wood: { m: 2.4, d: 6, glsl: `float w=u.y*12.,i=floor(w),f=fract(w),v=hash1(i*1.7+2.); float j=smoothstep(.0,.05,min(f,1.-f)); float x=u.x+v; float end=smoothstep(0.,.004,abs(fract(x)-.5)); float g=ridge(vec2(fract(x),u.y),vec2(3.,96.),i+3.),k=F(u,60.); h=j*end*(.7+.2*g); c=vec3(.46,.33,.215)*(.62+.5*v)*(.6+.62*g)*(.9+.2*k); c*=mix(.25,1.,j*end); r=.78; ` },
  tiles: { m: 2.4, d: 45, glsl: `vec2 q=u*vec2(10.,8.),i=floor(q),f=fract(q); float v=hash2(i+9.),s=sin(f.x*3.14159); h=s*(1.-.55*f.y)+.12*(1.-smoothstep(.0,.08,f.y)); float g=F(u,8.); c=mix(vec3(.42,.17,.09),vec3(.62,.3,.17),v)*(.62+.5*g)*(.35+.65*smoothstep(0.,.35,s)); r=.85; ` },
  granite: { m: 2.6, d: 1, glsl: `vec3 a=V(u,150.),b=V(u+.4,60.); float g=F(u,5.); c=mix(vec3(.26,.26,.27),vec3(.62,.6,.58),a.z)*(.8+.3*g); c=mix(c,vec3(.1),step(.8,b.z)*smoothstep(.5,.2,b.x)*.7); vec2 q=fract(u*vec2(2.,2.)); float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); h=smoothstep(0.,.004,e); c*=mix(.4,1.,h); r=.22+.2*a.z; ` },
  leaves: { m: 2.2, d: 60, glsl: `h=0.; c=vec3(.012,.02,.006); float g=F(u,5.); for(int k=0;k<4;k++){ float per=20.+float(k)*5.; vec2 p=u*per+float(k)*.37,i=floor(p),f=fract(p); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y),id=mod(i+o,per); vec2 q=hash22(id+float(k)*31.); float an=q.x*6.283; vec2 d=f-o-q*.7-.15; d=mat2(cos(an),-sin(an),sin(an),cos(an))*d; float l=1.-length(d*vec2(1.,2.1+q.y))*1.55; float z=q.y*.5+float(k)*.16+l*.18; if(l>0.&&z>h){ h=z; float vein=smoothstep(.02,.0,abs(d.y)); c=mix(vec3(.05,.1,.022),vec3(.16,.25,.05),q.x)*(.35+.75*z)*(.8+.5*g)*(1.+.25*vein); } } } h=clamp(h,0.,1.); r=.62; ` },
}
const names = Object.keys(RECIPES)
/** Layer numbers, for shaders and for vertices that name their material. */
export const LAYER = Object.fromEntries(names.map((name, i) => [name, i]))
export const SCALE = names.map((name) => RECIPES[name].m)

/** `surface(s, layer, uv, T, B, tint, bump)` paints a Surf. `uv` is in metres; T and B are the directions uv grows in. */
export const SURFACE = /* glsl */ `
uniform sampler2DArray uColor,uRelief;
const float TILE_M[${names.length}]=float[](${SCALE.map((m) => m.toFixed(2)).join(",")});
vec4 colorAt(float layer,vec2 m){ return texture(uColor,vec3(m/TILE_M[int(layer+.5)],layer)); }
void surface(inout Surf s,float layer,vec2 m,vec3 T,vec3 B,vec3 tint,float bump){
  vec3 q=vec3(m/TILE_M[int(layer+.5)],layer); vec4 c=texture(uColor,q),n=texture(uRelief,q);
  s.alb=c.rgb*c.rgb*tint; s.rough=c.a; s.ao*=mix(1.,n.a,.8); vec2 k=(n.xy*2.-1.)*bump; s.N=normalize(s.N+T*k.x+B*k.y);
}
// Picks the side a wall faces, so flat walls need no texture coordinates of their own.
void faces(vec3 P,vec3 N,out vec2 m,out vec3 T,out vec3 B){ vec3 a=abs(N); B=vec3(0,1,0);
  if(a.y>max(a.x,a.z)){ m=P.xz; T=vec3(1,0,0); B=vec3(0,0,1); } else if(a.x>a.z){ m=vec2(-P.z*sign(N.x),P.y); T=vec3(0,0,-sign(N.x)); } else { m=vec2(P.x*sign(N.z),P.y); T=vec3(sign(N.z),0,0); } }
`
/** Paints every layer. */
export async function paintSurfaces(renderer, { size = 512, sharp = 8 } = {}) {
  const gl = renderer.getContext()
  const make = () => {
    const target = new WebGLArrayRenderTarget(size, size, names.length)
    Object.assign(target.texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: sharp, generateMipmaps: false })
    target.depthBuffer = false
    return target
  }
  const color = make(), relief = make()
  G.uColor.value = color.texture
  G.uRelief.value = relief.texture
  const height = buffer(size, size, { wrapS: RepeatWrapping, wrapT: RepeatWrapping })
  // Bumps and the shade between them, both read off the painted height.
  const carve = pass(`uniform sampler2D t; uniform float k; const float e=1./${size}.; float H(vec2 o){ return textureLod(t,uv+o*e,0.).r; }
void main(){ float h=H(vec2(0.)),a=0.; vec2 n=vec2(H(vec2(1.,0.))-H(vec2(-1.,0.)),H(vec2(0.,1.))-H(vec2(0.,-1.)))*k;
 for(int i=0;i<8;i++){ float t=float(i)*.7854; a+=max(H(vec2(cos(t),sin(t))*3.5)-h,0.); }
 gl_FragColor=vec4(clamp(-n*.5+.5,0.,1.),clamp(h,0.,1.),clamp(1.-a*.32,0.,1.)); }`, { t: { value: height.texture }, k: { value: 0 } })
  const painters = names.map((name) =>
    pass(`${TILE} uniform float mode; void main(){ vec2 u=uv; vec3 c; float r,h; ${RECIPES[name].glsl}
 gl_FragColor=mode<.5?vec4(sqrt(clamp(c,0.,1.)),clamp(r,.04,1.)):vec4(h); }`, { mode: { value: 0 } }),
  )
  await warm(renderer, [carve, ...painters])
  painters.forEach((paint, layer) => {
    const { m, d } = RECIPES[names[layer]]
    paint.draw(renderer, color, layer)
    paint.uniforms.mode.value = 1
    paint.draw(renderer, height)
    carve.uniforms.k.value = (d * size) / (2000 * m)
    carve.draw(renderer, relief, layer)
    paint.dispose()
  })
  carve.dispose()
  height.dispose()
  for (const { texture } of [color, relief]) {
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(texture).__webglTexture)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }
  renderer.state.unbindTexture()
  return () => [color, relief].forEach((t) => t.dispose())
}
