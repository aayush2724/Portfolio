import { BufferAttribute, BufferGeometry } from "three"
import { material } from "../gfx/shared"
import { SURFACE } from "../gfx/surfaces"
import { AVENUES, EDGE, KERB, STREETS, WALK, aveHalf, blocks, strHalf } from "./plan"

const CORNER = 5 // radius of a pavement corner

/** Roads as one flat sheet, blocks as raised slabs with rounded corners. The shader paints everything on them. */
export function groundGeometry() {
  const pos = [], nor = [], area = [], index = []
  const point = (x, y, z, n, kind, b) => (pos.push(x, y, z), nor.push(...n), area.push(...(b ? [b.x, b.z, b.hw, b.hd] : [0, 0, 0, 0]), kind), pos.length / 3 - 1)
  // Tiles keep perspective error away from the lane paint and let the depth test reject hidden road early.
  const xs = [EDGE.left - 34, ...AVENUES, EDGE.right + 34], zs = [EDGE.back - 26, ...STREETS, EDGE.front]
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const a = point(xs[i], 0, zs[j + 1], [0, 1, 0], 0)
      point(xs[i + 1], 0, zs[j + 1], [0, 1, 0], 0)
      point(xs[i + 1], 0, zs[j], [0, 1, 0], 0)
      point(xs[i], 0, zs[j], [0, 1, 0], 0)
      index.push(a, a + 1, a + 2, a, a + 2, a + 3)
    }
  const slab = (x0, z0, x1, z1, kind, r = CORNER) => {
    const b = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 }, rim = []
    for (const [cx, cz, from] of [[x0 + r, z1 - r, 180], [x1 - r, z1 - r, 90], [x1 - r, z0 + r, 0], [x0 + r, z0 + r, -90]])
      for (let k = 0; k <= 6; k++) {
        const t = ((from - k * 15) * Math.PI) / 180
        rim.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t)])
      }
    const c = point(b.x, KERB, b.z, [0, 1, 0], kind, b)
    rim.forEach(([x, z]) => point(x, KERB, z, [0, 1, 0], kind, b))
    rim.forEach((_, i) => index.push(c, c + 1 + i, c + 1 + ((i + 1) % rim.length)))
    rim.forEach(([x, z, nx, nz], i) => {
      const [u, w, mx, mz] = rim[(i + 1) % rim.length]
      const a = point(x, 0, z, [nx, 0, nz], kind, b)
      point(u, 0, w, [mx, 0, mz], kind, b)
      point(u, KERB, w, [mx, 0, mz], kind, b)
      point(x, KERB, z, [nx, 0, nz], kind, b)
      index.push(a, a + 1, a + 2, a, a + 2, a + 3)
    })
  }
  const floor = { h: 2, w: 3, l: 4, a: 2, s: 2, x: 2 }
  for (const b of blocks) slab(b.x0 - WALK, b.z0 - WALK, b.x1 + WALK, b.z1 + WALK, floor[b.code] || 1)
  // The boulevard's planted middle, one island per block.
  for (let j = 0; j < STREETS.length - 1; j++) slab(-2, STREETS[j] + strHalf(j) + 7, 2, STREETS[j + 1] - strHalf(j + 1) - 7, 5, 1.6)
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3))
  const zone = new Float32Array((area.length / 5) * 4), kind = new Float32Array(area.length / 5)
  for (let i = 0; i < kind.length; i++) {
    zone.set(area.slice(i * 5, i * 5 + 4), i * 4)
    kind[i] = area[i * 5 + 4]
  }
  g.setAttribute("zone", new BufferAttribute(zone, 4))
  g.setAttribute("sort", new BufferAttribute(kind, 1))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}

/** Lane paint, wear, cracks, patches, manholes and puddles, shared by every tarred surface. */
export const ROAD = /* glsl */ `
float bandAA(float d,float w,float px){ return clamp((w-abs(d))/px+.5,0.,1.); }
// Turn arrow pointing up +y, foot at the origin. kind 0 straight on, 1 left, 2 right.
float arrow(vec2 p,float kind){ float s=1.; if(kind>1.5) p.x=-p.x;
  if(kind<.5){ float shaft=max(abs(p.x)-.09,abs(p.y-1.)-1.); vec2 h=vec2(abs(p.x),p.y-2.); float head=max(h.x*.86+h.y*.5-.42,-h.y); return min(shaft,head); }
  float shaft=max(abs(p.x-.2)-.09,abs(p.y-.8)-.8); float arm=max(abs(p.y-1.55)-.09,abs(p.x+.05)-.3); vec2 h=vec2(abs(p.y-1.55),-p.x-.3); float head=max(h.x*.86+h.y*.5-.36,-h.y); return min(min(shaft,arm),head); }
struct Tar{ float paint,yellow,wear; };
void tarmac(inout Surf s,vec2 p,float px,float lane,float gutter,float paint,float yellow){
  // Two sizes of the same stones hide the repeat and keep detail close up.
  vec4 a=colorAt(0.,p),b=colorAt(0.,p.yx*.31+7.3); vec4 n=texture(uRelief,vec3(p/3.2,0.)); float big=vnoise(p*.071)*.6+vnoise(p*.23+9.)*.4;
  vec3 c=mix(vec3(.066,.065,.064),a.rgb*a.rgb*(b.rgb*b.rgb/.075),.55)*mix(.75,1.4,big); s.rough=a.a; vec2 k=n.xy*2.-1.; s.ao*=mix(1.,n.a,.6);
  // Tyres polish two tracks per lane; oil drips between them.
  float tyre=(abs(lane)-.82)/.32,track=exp(-tyre*tyre);
  c*=1.-.16*track+.1*(1.-track)*big; s.rough-=.07*track;
  c*=1.-.28*exp(-lane*lane/.09)*smoothstep(.5,.8,vnoise(p*vec2(.4,.4)+3.));
  // Repairs: squared-off patches with a tar seam.
  vec2 cell=floor(p/vec2(17.,13.)),q=fract(p/vec2(17.,13.))*vec2(17.,13.); vec3 h=hash32(cell+5.); vec2 half_=vec2(1.2+3.6*h.x,.8+2.2*h.y),o=abs(q-vec2(8.5,6.5)-(h.yz-.5)*5.)-half_; float e=max(o.x,o.y);
  if(h.z>.45){ c=mix(c,c*mix(.62,1.35,h.x),clamp(-e/px+.5,0.,1.)); float seam=bandAA(e,.035,px); c=mix(c,vec3(.012),seam*.85); s.rough=mix(s.rough,.42,seam); }
#ifdef ROAD_DETAIL
  // Cracks, some filled with tar. Skip the noise grid once the lines fade out.
  if(px<.35 && uLite<.5){
  vec2 w=p*.17+vec2(fbm(p*.5),fbm(p*.5+31.))*.5; vec2 i=floor(w),f=fract(w); float d1=9.,d2=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),r=g+hash22(i+g)-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; }
  float line=sqrt(d2)-sqrt(d1),old=smoothstep(.5,.66,vnoise(p*.045+20.)); float crack=clamp((.016+.02*vnoise(p*2.)-line)/(px*.2)+.5,0.,1.)*old*(1.-smoothstep(.08,.35,px)); c=mix(c,vec3(.01),crack*.9); k*=1.-crack; s.rough=mix(s.rough,.4,crack*step(.5,h.x));
  }
#endif
  c=mix(c,vec3(.115,.1,.08)*(.7+.6*big),.55*smoothstep(1.1,.0,gutter)); // dust settles at the edges
  // Lane paint is thick, bright and scuffed.
  float scuff=smoothstep(.22,.52,vnoise(p*5.1)*.5+vnoise(p*1.1+4.)*.35+a.r*.9)*(1.-.45*track); paint*=scuff; c=mix(c,mix(vec3(.62,.61,.57),vec3(.62,.4,.05),yellow),paint*.88); s.rough=mix(s.rough,.55,paint); k*=1.-.6*paint;
  vec2 mc=floor(p/vec2(23.,31.)),mq=fract(p/vec2(23.,31.))*vec2(23.,31.)-vec2(11.5,15.5)-(hash22(mc+9.)-.5)*vec2(14.,20.); float mr=length(mq);
  if(mr<.5&&gutter>1.2){ float lid=clamp((.4-mr)/px+.5,0.,1.),g=max(step(.72,abs(sin(mq.x*22.))),step(.72,abs(sin(mq.y*22.)))); s.metal=.75*lid; c=mix(c*(1.-.5*step(mr,.46)),vec3(.16,.15,.14)*(.55+.45*g),lid); s.rough=mix(s.rough,.42,lid); k*=1.-lid; }
  s.alb=c; s.N=normalize(vec3(k.x,1.,k.y)*vec3(.9,1.,.9));
}
/** Rain darkens the ground, fills the low spots and turns them into mirrors. */
void soak(inout Surf s,vec2 p,float px,float gutter,float porous){
  if(uWet<.01) return; float low=fbm(p*.085)*.75+fbm(p*.42+11.)*.32+.12*smoothstep(1.6,.2,gutter); float pool=smoothstep(.61-.17*uWet,.68-.14*uWet,low)*uWet*(1.-porous);
  s.alb*=mix(1.,mix(.52,.8,s.metal),uWet); s.rough=mix(mix(s.rough,.34+.12*(s.rough-.8),uWet*.9),.035,pool); s.alb*=1.-.4*pool; s.f0=mix(s.f0,vec3(.03),uWet);
  vec3 up=vec3(0,1,0); vec2 rip=vec2(0.); if(uRain>.01&&uLite<.5&&px<.08) for(int i=0;i<2;i++){ vec2 g=p*(2.1+float(i)*.9)+float(i)*3.7,c=floor(g),f=fract(g)-.5; float t=fract(uTime*(1.3+.4*float(i))+hash2(c)); f-=(hash22(c+floor(uTime*(1.3+.4*float(i))+hash2(c)))-.5)*.6; float r=length(f); float ring=sin((r-t*.45)*46.)*exp(-169.*(r-t*.45)*(r-t*.45))*(1.-t); rip+=f/max(r,1e-3)*ring; }
  s.N=normalize(mix(s.N,up,mix(.55*uWet,.985,pool))+vec3(rip.x,0.,rip.y)*.35*uRain*(.3+.7*pool));
  if(uReflectOn>.5){ s.seen=vec4(mirrored(vP,s.N.xz*vec2(.09,-.16)*(1.-.4*s.rough)),smoothstep(.42,.22,s.rough)*smoothstep(.12,.45,uWet)*smoothstep(1.6,.5,abs(vP.y-uReflectY))); }
}
`
/** Dry Californian ground: olive scrub fading into gold grass and bare earth. */
export const MEADOW = /* glsl */ `
void meadow(inout Surf s,vec2 p,vec3 T,vec3 B,float px,float big,float bare){
  surface(s,8.,p,T,B,vec3(1.),1.1); vec4 k=colorAt(8.,mat2(.8,.6,-.6,.8)*p*.173+3.7); float t=mix(lum(s.alb)/.12,1.,smoothstep(.08,.5,px))*mix(1.,lum(k.rgb*k.rgb)/.12,.75);
  float dry=vnoise(p*.031+7.)*.55+vnoise(p*.11+2.)*.3+vnoise(p*.9)*.15; vec3 c=mix(vec3(.082,.094,.036),vec3(.31,.235,.105),smoothstep(.3,.68,dry+.25*(big-.5))); s.alb=c*clamp(t,.35,1.9);
  float dirt=smoothstep(.6,.76,vnoise(p*.05+31.)*.8+bare); if(dirt>.01){ Surf d=s; surface(d,9.,p*1.3,T,B,vec3(.62,.5,.4),.8); s.alb=mix(s.alb,d.alb,dirt*.85); s.N=normalize(mix(s.N,d.N,dirt)); }
  float bush=smoothstep(.6,.72,vnoise(p*.19+3.)*.7+vnoise(p*.63)*.3)*smoothstep(.3,.6,vnoise(p*.017+9.)); s.alb=mix(s.alb,vec3(.03,.042,.014)*(.6+.8*vnoise(p*3.)),bush*.8*(1.-dirt)); s.rough=.95; }
`
const list = (a) => a.map((v) => v.toFixed(1)).join(",")

export const groundMaterial = (detail) =>
  material({
    name: "ground",
    defines: detail ? { ROAD_DETAIL: 1 } : {},
    vary: "flat varying vec4 vZone; varying float vSort;",
    vertHead: "attribute vec4 zone; attribute float sort;",
    vertex: "vZone=zone; vSort=sort;",
    head: `${SURFACE}${ROAD}${MEADOW}
const float AVE_H[9]=float[](${list(AVENUES.map((_, i) => aveHalf(i)))}); const float STR_H[9]=float[](${list(STREETS.map((_, j) => strHalf(j)))});`,
    fragment: /* glsl */ `
vec2 p=P.xz; float px=max(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y)))); float gutter=9.,porous=0.;
if(vSort<.5){
  float ai=clamp(floor((p.x+480.)/120.+.5),0.,8.),si=clamp(floor((p.y+540.)/90.+.5),0.,8.); float ax=p.x+480.-ai*120.,sz=p.y+540.-si*90.,ah=AVE_H[int(ai)],sh=STR_H[int(si)];
  float da=ah-abs(ax),ds=sh-abs(sz); bool onA=da>-.3,onS=ds>-.3; float paint=0.,yellow=0.,lane=3.; gutter=min(onA?da:9.,onS?ds:9.);
  float turn=length(vec2(da,ds)+${CORNER.toFixed(1)})-${CORNER.toFixed(1)}; bool nook=!onA&&!onS&&min(da,ds)>-${CORNER.toFixed(1)}&&turn>-.2; // the wedge of road outside a rounded corner
  if(nook) gutter=max(turn,0.);
  if(onA&&onS) gutter=9.;
  else if(onA||onS){
    float x=onA?ax:-sz,y=onA?-sz:-ax,hw=onA?ah:sh,from=onA?-ds:-da,ax_=abs(x); // x across the road (positive keeps right), from: metres to the crossing
    bool main_=hw>12.,beach=!onA&&hw>9.; float first=main_?2.4:0.,wide=main_?3.5:3.7; float lanes=main_?3.:hw>7.5?2.:1.; bool coming=onA?(x*sz>0.):(x*(p.x+480.-ai*120.)>0.);
    float in_=(ax_-first)/wide,li=floor(in_); lane=(fract(in_)-.5)*wide; if(li>=lanes) lane=3.;
    if(!main_){ float d=ax_-.13; paint=bandAA(d,.055,px); yellow=1.; } else { paint=bandAA(ax_-2.35,.06,px); yellow=1.; }
    float sep=0.; for(float k=1.;k<lanes;k++) sep=max(sep,bandAA(ax_-first-wide*k,.06,px)); float dash=smoothstep(-.02,.02,abs(fract(p.y*(onA?1.:0.)/9.+p.x*(onA?0.:1.)/9.)-.5)-.17); sep*=from<17.?1.:dash; if(sep>paint){ paint=sep; yellow=0.; }
    if(!main_&&hw<7.5){ float bay=bandAA(ax_-4.35,.045,px)*step(12.,from)*.0; float t=onA?p.y:p.x; float tick=bandAA((fract(t/6.2)-.5)*6.2,.05,px)*step(4.6,ax_)*step(ax_,6.8)*step(14.,from); if(tick>paint){ paint=tick; yellow=0.; } paint=max(paint,bay); }
    float edge=bandAA(ax_-hw+.42,.05,px)*step(6.,from)*(hw>7.5?1.:0.); if(edge>paint){ paint=edge; yellow=0.; }
    if(from<7.2){ float stop=bandAA(from-5.9,.22,px)*step(first,ax_)*step(ax_,first+wide*lanes+.3)*(coming?1.:0.); float zebra=smoothstep(-px*1.2,px*1.2,abs(fract(x/1.15)-.5)-.23)*step(1.5,from)*step(from,4.5)*step(ax_,hw-.5); if(from<5.4){ paint=0.; } if(max(stop,zebra)>paint){ paint=max(stop,zebra); yellow=0.; } }
    if(coming&&from>8.5&&from<13.&&li<lanes&&ax_>first){ float kind=lanes<1.5?0.:li<.5?1.:li>lanes-1.5?(hash2(vec2(ai,si))<.5?2.:0.):0.; float a=arrow(vec2(lane,12.1-from)*vec2(1.,.72),kind); float on=clamp(-a/px+.5,0.,1.); if(on>paint){ paint=on; yellow=0.; } }
  }
  if(onA||onS||nook) tarmac(s,p,px,lane,gutter,paint,yellow);
  else if(p.y>185.){ surface(s,2.,p,vec3(1,0,0),vec3(0,0,1),vec3(1.12,1.02,.88),1.); s.alb*=mix(.8,1.1,vnoise(p*.35)); }
  else if(p.x>480.){ tarmac(s,p,px,3.,9.,0.,0.); s.alb*=1.7; } else { meadow(s,p,vec3(1,0,0),vec3(0,0,1),px,.5,.12); porous=1.; }
} else {
  // Pavement, kerb stone, then whatever the block is made of.
  vec2 a=abs(p-vZone.xy)-(vZone.zw-${CORNER.toFixed(1)}); float in_=-(length(max(a,0.))+min(max(a.x,a.y),0.)-${CORNER.toFixed(1)}); float walk=${WALK.toFixed(1)};
  if(vSort>4.5){ if(in_<.35){ s.alb=vec3(.42,.4,.37); s.rough=.85; } else { surface(s,8.,p,vec3(1,0,0),vec3(0,0,1),vec3(1.),1.2); porous=1.; } }
  else if(in_<.3||s.N.y<.5){ surface(s,1.,s.N.y<.5?vec2(p.x+p.y,P.y):p,vec3(1,0,0),vec3(0,0,1),vec3(1.02,1.,.95),.6); float t=abs(a.x)<abs(a.y)?p.x:p.y; s.alb*=mix(1.,.5,bandAA((fract(t/1.6)-.5)*1.6,.012,px)); s.alb*=s.N.y<.5?.75:1.; }
  else if(in_<walk+.2||vSort<1.5){ surface(s,2.,p,vec3(1,0,0),vec3(0,0,1),mix(vec3(1.),vec3(.86,.8,.74),step(.5,hash2(vZone.xy))),1.); float g=vnoise(p*.35)*.6+vnoise(p*1.7)*.4; s.alb*=mix(.72,1.12,g); float stain=smoothstep(.72,.8,vnoise(p*2.3+40.)); s.alb*=1.-.35*stain; }
  else if(vSort<2.5){ surface(s,8.,p,vec3(1,0,0),vec3(0,0,1),vec3(1.),1.2); porous=1.; }
  else if(vSort<3.5){ tarmac(s,p,px,3.,9.,0.,0.); s.alb*=1.5; }
  else { surface(s,8.,p,vec3(1,0,0),vec3(0,0,1),vec3(1.05),1.2); porous=1.; }
  gutter=9.;
}
soak(s,p,px,gutter,porous);`,
  })
