import { BufferAttribute, BufferGeometry, Color } from "three"
import { material } from "../gfx/shared"
import { SURFACE } from "../gfx/surfaces"
import { SHOPS, SIGN, signSheet } from "./signs"

/** Collects walls. Each point knows where it is on its wall, so the shader can lay out floors and windows. */
export default class Walls {
  constructor() {
    this.pos = []
    this.nor = []
    this.wall = []
    this.look = []
    this.tint = []
    this.index = []
  }

  point(x, y, z, nx, nz, u, width, s, shop) {
    this.pos.push(x, y, z)
    this.nor.push(nx * 127, 0, nz * 127)
    this.wall.push(u, y - s.foot, width, s.y1 - s.foot)
    this.look.push(s.style, s.seed, shop ? 1 : 0, s.lit ?? 128)
    this.tint.push(...s.rgb, 0)
    return this.pos.length / 3 - 1
  }

  /** `side(nx, nz)` says how each wall is used: "front", "back" or "" to leave it out. */
  solid(s, side) {
    const c = new Color(s.tint), n = s.poly.length
    const base = { ...s, foot: s.foot ?? 0, rgb: [c.r, c.g, c.b].map((v) => Math.round(Math.sqrt(v) * 255)) }
    const edges = s.poly.map(([ax, az], i) => {
      const [bx, bz] = s.poly[(i + 1) % n], l = Math.hypot(bx - ax, bz - az)
      return { ax, az, bx, bz, l, nx: -(bz - az) / l, nz: (bx - ax) / l }
    })
    let u = 0
    const round = edges.reduce((sum, e) => sum + e.l, 0)
    edges.forEach((e, i) => {
      if (e.l < 0.05) return
      const use = side(e.nx, e.nz)
      const look = use === "back" ? { ...base, style: 8 } : base
      const from = s.round ? u : 0, width = s.round ? round : e.l, before = edges[(i + n - 1) % n], after = edges[(i + 1) % n]
      // Curved walls share the direction of their neighbours, so light rolls around them.
      const blend = (o) => { const x = e.nx + o.nx, z = e.nz + o.nz, l = Math.hypot(x, z); return [x / l, z / l] }
      const [ax, az] = s.round ? blend(before) : [e.nx, e.nz], [bx, bz] = s.round ? blend(after) : [e.nx, e.nz]
      const shop = s.shop && use === "front"
      if (use) {
        const a = this.point(e.ax, s.y0, e.az, ax, az, from, width, look, shop)
        this.point(e.bx, s.y0, e.bz, bx, bz, from + e.l, width, look, shop)
        this.point(e.bx, s.y1, e.bz, bx, bz, from + e.l, width, look, shop)
        this.point(e.ax, s.y1, e.az, ax, az, from, width, look, shop)
        this.index.push(a, a + 1, a + 2, a, a + 2, a + 3)
      }
      u += e.l
    })
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute("normal", new BufferAttribute(Int8Array.from(this.nor, Math.round), 3, true))
    g.setAttribute("wall", new BufferAttribute(new Float32Array(this.wall), 4))
    g.setAttribute("look", new BufferAttribute(new Uint8Array(this.look), 4))
    g.setAttribute("tint", new BufferAttribute(new Uint8Array(this.tint), 4, true))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }
}

export const facade = (detail) =>
  material({
    name: "facade",
    defines: detail ? { ROOM_DETAIL: 1 } : {},
    vary: "varying vec4 vWall; flat varying vec4 vLook; flat varying vec3 vTint;",
    vertHead: "attribute vec4 wall; attribute vec4 look; attribute vec4 tint;",
    vertex: "vWall=wall; vLook=look; vTint=tint.rgb*tint.rgb;",
    uniforms: { tSigns: { value: signSheet() } },
    head: /* glsl */ `${SURFACE}${SIGN}
// Looks into a box-shaped room behind the glass. q is where the ray enters, d its direction, size the room.
vec3 room(vec2 q,vec3 d,vec3 size,vec2 id,float shop){
  vec3 k=1./max(abs(d),vec3(1e-3)); vec3 t=vec3((d.x>0.?size.x-q.x:q.x)*k.x,(d.y>0.?size.y-q.y:q.y)*k.y,size.z*k.z);
  float m=min(t.x,min(t.y,t.z)); vec3 h=vec3(q,0.)+d*m; vec3 r=hash32(id*1.7+3.);
  vec3 wall=mix(vec3(.5,.42,.33),mix(vec3(.3,.36,.4),vec3(.5,.3,.22),r.y),r.x); if(shop>.5&&r.z<.5) wall*=.45; vec3 c;
  if(m==t.y){ if(d.y<0.) c=mix(vec3(.26,.17,.1),vec3(.24,.24,.26),step(.5,r.z))*.7; else { vec2 g=abs(fract(h.xz/vec2(2.2,1.6))-.5); c=wall*.7+2.4*smoothstep(.12,.1,max(g.x*.8,g.y*2.2)); } }
  else if(m==t.z){ c=wall; vec2 g=h.xy; float w=hash2(id+floor(g.x/1.3));
    if(shop>.5){ vec2 s=vec2(fract(g.x/1.1),fract(g.y/.55)); vec3 goods=hash32(floor(vec2(g.x/.27,g.y/.55))+id); vec3 tone=mix(vec3(lum(goods)),goods,.45)*mix(vec3(1.,.8,.6),r.zxy,.4); c=mix(wall*.35,tone*tone*.9,step(.12,s.y)*step(s.y,.12+.75*goods.y)*step(g.y,2.4)); }
    else { c*=mix(1.,.3+.4*w,step(g.y,.9+w)*step(.35,w)); c=mix(c,hash32(id+floor(g.x/1.9)),.7*step(1.4,g.y)*step(g.y,2.1)*step(.3,fract(g.x/1.9))*step(.6,w)); } }
  else { c=wall*.8; if(shop>.5) c*=.6+.4*step(.2,fract(h.y/.6)); }
  float depth=h.z/size.z; vec3 lamp=vec3(size.x*.5,size.y,size.z*.45)-h; return c*(.16+.95/(1.+dot(lamp,lamp)*.3))*(1.-.5*depth); }
// The goods in a shop window, .7 m behind the glass. a is the point looked at, y counting from the plinth; kind as in signs.js.
// Returns colour and cover; glow is light of their own.
vec4 wares(vec2 a,float kind,vec2 id,out float glow){
  float y=a.y,w=kind<.5?.92:kind<1.5?1.35:kind<2.5?.7:kind<3.5?.34:1.5,i=floor(a.x/w),x=(fract(a.x/w)-.5)*w,ax=abs(x),e=2.; glow=0.; if(y<0.) return vec4(0.);
  vec3 g=hash32(vec2(i,3.)+id*3.1),dye=hash32(vec2(i*7.+2.,id.x+id.y)),c=vec3(0.); dye=mix(vec3(lum(dye)),dye,kind<.5?.5:.75); dye*=dye;
  if(kind<.5){ // mannequins in trousers or a skirt
    if(g.x>.8||y>1.74) return vec4(0.);
    if(y>1.38){ vec2 k=vec2(x/.085,(y-1.6)/.13); c=vec3(.6); e=y<1.5&&ax<.045?.5:length(k); }
    else {
      if(y>.8){ e=ax/(mix(.15,.205,smoothstep(.95,1.28,y))*sqrt(saturate((1.42-y)*9.))+1e-3); c=dye; if(e>1.&&y<1.33) e=abs(ax-.25-(1.3-y)*.06)/.042; }
      if(e>1.&&y<.95){ if(g.y<.5) { e=abs(ax-.085)/(.045+.035*smoothstep(.25,.8,y)); c=dye.zxy*.5; } else if(y>.42) { e=ax/mix(.34,.16,(y-.42)/.53); c=dye; } else { e=abs(ax-.08)/.04; c=vec3(.6); } }
    } }
  else if(kind<1.5){ // cakes and loaves on three shelves, lamps above
    if(y<.9){ float v=fract(y/.3)*.3,k=floor(a.x/.24); vec3 f=hash32(vec2(k,floor(y/.3))+id); if(v<.028){ e=0.; c=vec3(.32,.2,.11); } else if(f.x<.85){ e=length(vec2((fract(a.x/.24)-.5)*.24,v-.11)/vec2(.1,.085)); c=f.z>.8?vec3(.5,.1,.12):mix(vec3(.5,.26,.08),vec3(.78,.58,.28),f.y); } }
    else if(y>1.42){ if(y<1.62){ e=ax/mix(.2,.06,(y-1.42)/.2); c=vec3(.04); if(y<1.45){ c=vec3(1.,.72,.38); glow=1.; } } else { e=ax/.008; c=vec3(.03); } } }
  else if(kind<2.5){ // plants in pots
    float pot=.2+.16*g.x; if(y<pot){ e=ax/(.1+.22*y); c=g.y<.5?vec3(.42,.18,.09):vec3(.6); }
    else { float r=.2+.16*g.z; vec2 k=vec2(x,y-pot-r*.8); e=(length(k)+(vnoise(k*23.+i*5.)-.5)*.16)/r; float b=hash2(floor(k*26.)+i); c=mix(vec3(.05,.13,.03),vec3(.17,.32,.07),b); if(g.y>.45&&b>.7) c=dye*1.2+.08; } }
  else if(kind<3.5){ // stacks of boxes and books
    float v=y/.26; if(v<1.+floor(g.x*3.9)){ vec3 b=hash32(vec2(i,floor(v))+id*5.); vec2 k=abs(vec2(x/w,fract(v)-.5)); e=0.; c=mix(vec3(lum(b)),b,.65); c=c*c*.8+.02; c=mix(c,vec3(.7),step(k.x,.3)*step(k.y,.14)*step(.5,b.z))*(1.-.6*step(.465,max(k.x,k.y))); } }
  else { // screens
    vec2 k=vec2(x,y-.72-.35*step(.6,g.x))/(vec2(.62,.36)*(.7+.3*g.y)); if(max(abs(k.x),abs(k.y))<1.){ e=0.; if(max(abs(k.x),abs(k.y)*.97)>.95) c=vec3(.02); else { c=mix(dye*.8+vec3(.03,.08,.16),dye.zxy*.7,.5+.5*sin(k.x*2.+uTime*.7+i*2.)*cos(k.y*3.-uTime*.4)); c+=.5*step(abs(k.y+.5),.1)*step(abs(k.x),.6); glow=.55; } } else { e=k.y<0.?ax/.03:2.; c=vec3(.03); } }
  return e<1.?vec4(c*(.55+.45*sqrt(1.-e*e)),1.):vec4(0.); }`,
    fragment: /* glsl */ `
float style=floor(vLook.x+.5),seed=vLook.y; vec3 N=s.N,T=vec3(N.z,0.,-N.x),B=vec3(0,1,0);
vec3 E=vec3(dot(V,T),V.y,max(dot(V,N),.05)),S=vec3(dot(uSun,T),uSun.y,dot(uSun,N)); float u=vWall.x,v=vWall.y,W=vWall.z,H=vWall.w,px=max(fwidth(u),fwidth(v));
// The rhythm of each style: bay width, floor height, window half width, sill, head, depth of the frame, wall texture.
float bw=2.9,fh=3.4,hw=.62,sill=.85,head=2.75,D=.2,layer=3.,bars=1.,offices=0.;
if(style<.5){ bw=1.6; fh=3.9; hw=9.; sill=.05; head=3.85; D=.05; layer=14.; bars=0.; offices=1.; }
else if(style<1.5){}
else if(style<2.5){ bw=3.2; fh=3.9; hw=.74; sill=.75; head=3.1; D=.32; layer=5.; }
else if(style<3.5){ bw=2.; fh=3.7; hw=9.; sill=1.05; head=3.05; D=.34; layer=1.; bars=0.; offices=1.; }
else if(style<4.5){ bw=2.6; fh=3.7; hw=.8; sill=.8; head=3.2; D=.38; layer=4.; }
else if(style<5.5){ bw=3.7; hw=1.2; sill=.06; head=2.5; D=.24; layer=4.; }
else if(style<6.5){ bw=6.; fh=6.; hw=2.1; sill=4.1; head=5.1; D=.1; layer=6.; bars=3.; }
else if(style<7.5){ bw=3.5; fh=3.6; hw=1.47; sill=.28; head=3.32; D=.5; layer=1.; bars=0.; offices=1.; }
else { bw=3.8; fh=3.5; hw=.48; sill=1.1; head=2.5; D=.12; layer=fract(seed*.37)<.6?3.:4.; }
float base=vLook.z>.5?5.:style>5.5&&style<6.5?0.:5.; bool shop=vLook.z>.5&&v<base; bool plain=style>7.5;
float n=max(1.,floor(W/bw+.5)); bw=W/n; vec2 id=vec2(floor(u/bw),floor((v-base)/fh)),p=vec2(u-(id.x+.5)*bw,v-base-id.y*fh);
bool has=!shop&&v>base&&(id.y+1.)*fh+base<H+.2; if(plain) has=has&&hash2(id+seed)<.34; if(hw>5.) hw=bw*.5-(style<.5?.035:.05);
vec3 tint=vTint; vec2 c=vec2(0.,(sill+head)*.5),hs=vec2(hw,(head-sill)*.5); float unit=0.,uw=1.;
if(!has&&!shop&&v<base&&!plain&&style<5.5){ has=true; id.y=-1.; p.y=v; sill=1.; head=3.6; c.y=2.3; hs.y=1.3; }
if(shop){ float k=max(1.,floor(W/6.8+.5)); uw=W/k; unit=floor(u/uw); id=vec2(unit,-2.); p=vec2(u-(unit+.5)*uw,v); has=v<3.2; c=vec2(0.,1.68); hs=vec2(uw*.5-.32,1.42); D=.34; bars=0.; }
vec3 h=hash32(id+seed*1.31); vec2 q=p; bool glass=false; float wet=0.;
s.sun=1.; vec2 m=vec2(u,v)+vec2(seed*.37,seed*.11);
bool open=has&&all(lessThan(abs(p-c),hs));
if(open){
  q=p-E.xy/E.z*D; vec2 a=abs(q-c);
  if(all(lessThan(a,hs))){
    vec2 e=hs-a; float frame=.055; bool bar=min(e.x,e.y)<frame;
    if(bars>.5&&bars<2.) bar=bar||abs(q.x)<.025||abs(q.y-c.y-.12)<.025; else if(bars>2.) bar=bar||abs(fract(q.x/.7+.5)-.5)*.7<.03;
    if(style<.5&&!shop) bar=min(e.x,1e3)<.03||abs(q.y-1.02)<.03||q.y<.09;
    float door=0.; if(shop){ door=step(abs(q.x-uw*.28*(h.x<.5?-1.:1.)),.95); float dx=abs(q.x-uw*.28*(h.x<.5?-1.:1.)); bar=bar||(door>.5&&(abs(dx-.95)<.05||dx<.03||abs(q.y-2.4)<.04))||(door<.5&&(q.y<.55||abs(fract(q.x/1.9)-.5)>.485)); }
    bool panel=style<.5&&!shop&&q.y<1.; glass=!bar;
    // Light from the sun is cut off by the frame.
    vec2 sq=abs(q+S.xy/max(S.z,.05)*D-c); s.sun=step(sq.x,hs.x)*step(sq.y,hs.y);
    if(bar){ s.alb=shop?mix(vec3(.03),vec3(.5,.42,.3),step(.7,h.y)):mix(vec3(.05),vec3(.62),step(.45,hash1(seed))*step(.5,style)); s.rough=.45; s.metal=style<.5?.7:0.; s.ao=.8; }
    else {
      vec2 w=hash22(id+7.)-.5; s.N=normalize(N+T*(w.x*.022+.006*sin(q.y*2.1+h.x*9.))+B*(w.y*.018+.005*sin(q.x*2.7+h.y*9.)));
      s.alb=vec3(.012); s.rough=.05; s.f0=style<.5?mix(vec3(.09),tint*.42,.6):vec3(.05);
      vec2 rid=shop?id:vec2(floor(id.x*.5),id.y); vec3 size=shop?vec3(uw,3.4,6.5):vec3(bw*2.,fh,4.6); vec2 rq=shop?vec2(q.x+uw*.5,q.y):vec2(q.x+bw*.5+(id.x-rid.x*2.)*bw,q.y);
      float lod=smoothstep(.12,.5,px); vec3 in_=vec3(.3,.25,.2)*(shop?.8:.55);
      if(lod<1.&&uLite<.5) in_=mix(room(clamp(rq,vec2(.01),size.xy-.01),normalize(vec3(-E.xy,E.z)),size,rid+seed,shop?1.:0.),in_,lod);
      #ifdef ROOM_DETAIL
      // A second depth plane puts desks and monitor stands in front of the back wall.
      if(!shop&&offices>.5&&uLite<.5&&px<.12){
        vec2 desk=rq-E.xy/E.z*1.35;
        if(all(greaterThan(desk,vec2(0.)))&&all(lessThan(desk,size.xy))){
          float x=abs(mod(desk.x,1.6)-.8), y=desk.y;
          vec3 object=in_;
          if(x<.74&&abs(y-.78)<.04) object=vec3(.12,.075,.045);
          if((abs(x-.65)<.035&&y<.78)||(x<.035&&y>.78&&y<1.1)) object=vec3(.018);
          if(x<.34&&abs(y-1.23)<.205) object=vec3(.012,.017,.022);
          in_=mix(object,in_,smoothstep(.035,.12,px));
        }
      }
      #endif
      // Who is home: offices light whole floors, flats light single rooms.
      float r=offices>.5?hash2(vec2(id.y*3.1,floor(id.x/6.))+seed):hash2(rid+seed*2.3); float on=shop?step(.12,r):step(r,offices>.5?.46:.4);
#ifdef ROOM_DETAIL
      // A pendant and bookcase at different depths shift past one another as the viewer moves.
      if(!shop && offices<.5 && style!=6. && uLite<.5 && px<.105){
        vec2 ray=E.xy/E.z;
        vec2 shelf=rq-ray*2.8;
        if(r>.5) shelf.x=size.x-shelf.x;
        float fade=1.-smoothstep(.025,.105,px);
        if(shelf.x>.16 && shelf.x<1.62 && shelf.y>0. && shelf.y<2.16){
          vec2 cell=(shelf-vec2(.16,0.))/vec2(.104,.36);
          vec3 book=hash32(floor(cell)+rid+seed);
          vec3 wood=vec3(.105,.053,.026);
          vec3 item=fract(cell.y)<.1 || shelf.x<.21 || shelf.x>1.57 ? wood :
            fract(cell.y)<.54+.4*book.z ? .025+book*.18 : wood*.28;
          in_=mix(in_,item,fade);
        }
        vec2 shade=rq-ray*1.6-vec2(size.x*(.32+.36*r),size.y-.88);
        float x=abs(shade.x),y=shade.y;
        if(x<.014 && y>.22 && y<.88) in_=mix(in_,vec3(.035),fade);
        if(y>0. && y<.24 && x<.31-.53*y)
          in_=mix(in_,vec3(1.,.79,.52)*(.7+on*uNight*2.4)*(1.-y*2.),fade);
      }
#endif
      vec3 bulb=offices>.5?mix(vec3(1.,.9,.76),vec3(.86,.95,1.),h.x):mix(vec3(1.,.6,.3),vec3(1.,.82,.6),h.x); if(shop) bulb=mix(vec3(1.,.84,.66),vec3(.95,.97,1.),h.y);
      vec3 day=textureLod(uIrr,envUV(N),0.).rgb+uBounce,em=in_*(bulb*on*(shop?1.25*max(uNight,.6):.72*uNight)*(.55+.9*h.y)+day*(shop?.36:.05+.012*on));
      if(shop&&lod<1.&&uLite<.5&&abs(rq.x-E.x/E.z*.7-uw*.5-uw*.28*(h.x<.5?-1.:1.))>1.04){ // the plinth and what stands on it, lit by lamps, sky and any sun that gets in
        float glow,z=.7,name=floor(hash2(vec2(unit,seed)+9.)*${SHOPS.length}.); vec4 g=wares(vec2(rq.x-E.x/E.z*z,q.y-E.y/E.z*z-.6),WARES[int(name)],id+seed,glow); vec3 gn=N;
        if(g.a<.5&&E.y>0.&&q.y>.6){ z=(q.y-.6)*E.z/E.y; if(z<1.2){ g=vec4(mix(vec3(.4,.29,.18),vec3(.55),step(.5,h.z))*(.5+.5*smoothstep(0.,.35,abs(z-.7))),1.); gn=B; } }
        if(g.a>.5){ vec2 lit_=abs(q-E.xy/E.z*z+S.xy/max(S.z,.05)*z-c); float in2=S.z>0.&&lit_.x<hs.x&&lit_.y<hs.y?sunShadow(P,N)*max(dot(gn,uSun),0.):0.;
          em=mix(em,g.rgb*(bulb*max(on,.25)*1.15*max(uNight,.5)+day*.2+uSunCol*in2*.28)+g.rgb*glow*(1.+uNight),1.-lod); } }
      if(shop&&on>.5&&h.z>.35){ vec2 k=(q-vec2((h.x<.5?1.:-1.)*uw*.2,2.52))/vec2(1.5,.4)+.5; em=mix(em,(h.z<.75?vec3(1.,.16,.1):vec3(.15,.6,1.))*(1.3+1.4*uNight),sign_(vec2(k.x,1.-k.y),h.z<.85?48.:49.)); }
      float blind=step(style<.5?.88:.42,h.z)*step(1.-(h.y*.75+.1),(q.y-sill)/(head-sill)); if(!shop&&style>.5){ float cur=smoothstep(.02,.0,hs.x*(.3+.5*h.y)-a.x)*step(.5,h.x); blind=max(blind,cur); }
      if(!shop&&blind>.5){ float line=offices>.5?.75+.25*step(.3,fract(q.y*14.)):.8+.2*sin(q.x*38.+h.x*9.); vec3 dye=hash32(rid+seed+2.); vec3 cloth=mix(vec3(.7,.66,.58)*(.55+.6*dye.x),dye,offices>.5?.04:.16)*line; em=cloth*(bulb*on*.34*uNight+(textureLod(uIrr,envUV(N),0.).rgb+uBounce)*.13); }
      if(panel){ em=vec3(0.); s.alb=tint*.07; s.f0=mix(vec3(.07),tint*.35,.6); }
      s.emit=em*(1.-.7*step(style,.5)*(1.-uNight)*(shop?0.:1.));
    }
  } else {
    // The sides of the opening.
    vec2 over=a-hs; vec3 rn=over.x>over.y?-T*sign(q.x-c.x):-B*sign(q.y-c.y); s.N=rn; float into=clamp(max(over.x*E.z/max(abs(E.x),1e-3),over.y*E.z/max(abs(E.y),1e-3))/D,0.,1.);
    s.alb=tint*.55; s.rough=.9; s.ao=.55+.35*into; s.sun=rn.y>.5?1.:.6; if(shop) s.alb=tint*.4;
  }
} else {
  if(shop&&v>3.2&&v<4.35&&abs(p.x)<uw*.5-.1){ // the board above a shop
    vec3 k=hash32(vec2(unit*3.+1.,seed)+3.); vec3 ink=k.x<.3?vec3(1.,.93,.8):k.x<.45?vec3(1.,.22,.14):k.x<.6?vec3(.2,.75,1.):k.x<.74?vec3(1.,.62,.12):k.x<.87?vec3(.95,.25,.75):vec3(.45,1.,.62);
    vec3 board=k.y<.55?vec3(.018):k.y<.8?mix(vec3(.02),tint,.25):vec3(.02,.06,.09)+k.zxy*.05; float e=min(min(v-3.2,4.35-v),uw*.5-.1-abs(p.x));
    float t=sign_(vec2(p.x/6.4+.5,1.-(v-3.375)/.8),floor(hash2(vec2(unit,seed)+9.)*${SHOPS.length}.));
    s.alb=mix(board,ink*.8,t)*(.6+.4*step(.06,e)); s.rough=.35; s.emit=ink*t*(.12+2.6*uNight)*step(.1,k.z)+board*ink*uNight*.5; }
  else {
    surface(s,layer,m,T,B,vec3(1.),shop?.6:1.); vec3 grain=s.alb/.3; if(layer==3.) grain=s.alb/vec3(.27,.2,.17); if(layer==6.) grain=s.alb/.34; if(layer==14.) grain=vec3(1.);
    s.alb=tint*clamp(grain,.25,1.9); if(style<.5){ s.alb=tint*.3; s.metal=.8; s.rough=.35; }
    if(plain) s.alb=mix(s.alb,vec3(lum(s.alb)),.3)*.8;
    // Mouldings: sills, bands between floors, tall piers.
    float edge=0.; if(has){ float sy=p.y-sill; if(sy<0.&&sy>-.13&&abs(p.x)<hs.x+.12) edge=1.; float hy=p.y-head; if(hy>0.&&hy<.2&&abs(p.x)<hs.x+.1) edge=.8; }
    if(style==4.){ float pier=smoothstep(hw+.16,hw+.12,abs(p.x)); s.alb*=mix(1.12,.62,pier); s.N=normalize(s.N+T*sign(p.x)*.6*smoothstep(.06,.0,abs(abs(p.x)-hw-.14))); if(pier>.5) s.alb*=.8+.35*step(.5,fract(p.x*3.5)); }
    if(style==2.&&mod(id.y,4.)==0.&&p.y<.35) edge=.7;
    if(style==5.) edge=max(edge,step(p.y,.22)*.6);
    s.alb*=1.+.3*edge; s.N=normalize(s.N+B*edge*.25*(fract(p.y*3.)-.3));
    // Rain leaves streaks below sills and grime near the street.
    float streak=vnoise(vec2(u*5.,v*.16+seed))*vnoise(vec2(u*1.3+seed,v*.07)); s.alb*=1.-.42*smoothstep(.18,.62,streak)*step(.5,style); s.alb*=mix(.62,1.,smoothstep(0.,2.6,v+vnoise(vec2(u*1.1,3.))*1.6)); s.ao*=mix(.6,1.,smoothstep(0.,1.4,v));
    if(has&&p.y<sill&&p.y>sill-.5&&abs(p.x)<hs.x) s.ao*=mix(.75,1.,smoothstep(0.,.5,sill-p.y));
  }
}`,
  })
