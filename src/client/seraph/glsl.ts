// Seraphfall's materials, drawn by the map's own program (render/shader/frag.ts MATTER), which gets
// this code with the map's chunk (Decor.matter). It reads the plates' distances (Pl) and the grain
// (Gr, grain.ts) in the world's metres, at scales far apart that wind each other: no repeat shows,
// and no seam between two meshes.
import { GILT } from '../mesh';
import { PLATES } from '../render/textures';
import { GRAIN } from './grain';
import { ASHLAR } from './ruins/data';
import { INK_RGB } from '../drawn/data';
import {
  DRAWN_INK,
  DRAWN_SHADE,
  DRAWN_TINT,
  INK_BLOCKS,
  INK_BLOCK,
  INK_COURSES,
  INK_IRON,
  INK_TILE,
  RUST_INK,
  SCRATCH_LIFT,
} from './data';
import {
  BASALT,
  BLOCKY,
  BONY,
  FLESHY,
  HEAT,
  HORNY,
  IRONY,
  MOLTEN,
  STONY,
  SLOT,
  SWAY,
  VANES,
  WAYS,
  WIDTHS,
} from './matter';

const is = (l: number) => `abs(L-(${l}))<.004`;

/**
 * mt() gives a pixel its material, by the layer L at the place P seen at pw metres a pixel: its colour c, its relief h
 * (metres) and its highlight R (strength, exponent); dx, dy and dL are the derivatives of P and L.
 * mn() is three smooth noises from one read of the grain.
 * Each frequency k (cells a metre) weighs FD(k), 0 before its cells are 3 pixels wide: nothing
 * shimmers. A line w metres wide (ml()) is never thinner than a pixel, only fainter; ms()
 * is one along the plates' edges. No derivative is taken here: the branches are per pixel.
 *
 * ah is how much a pixel hides, which only the see-through feathers are drawn with (Decor.veil,
 * render/blend.ts gauze()): a shaft (horn) hides half, a vane lets most of what is behind it through, and
 * closes with the distance, so that the angel keeps its wings from afar.
 *
 * Basalt and lava set gw, how much of the pixel glows (frag.ts's g: no light, no shade there): the
 * cracks of basalt by how hot its vertex is (ht, matter.ts basalt()) and the lava between its
 * drifting crust. T is the time in seconds.
 *
 * All share a (4 m a cell) and b (60 cm, wound by a); all but the feathers g (18 cm), d (5 cm) and e
 * (2 cm) too, only as near as they show.
 * A feather reads its shaft from its layer (matter.ts vaned()): s metres off it, u along it, and v
 * where its barb leaves the shaft; i1 and i2 are its tufts and its
 * barbs, r1 and r2 what each has of its own. Its pw is measured across the barbs: they show from afar
 * on a feather seen along them.
 */
export const MATTER = `#define MATTER
uniform highp sampler3D Gr;uniform sampler2D Ik;
vec4 ip(vec3 P,vec3 dx,vec3 dy,float m,float pw){vec3 a=abs(cross(dx,dy));return textureLod(Ik,(a.x>max(a.y,a.z)?P.zy:a.z>a.y?P.xy:P.xz)/m,max(0.,log2(pw*${INK_TILE}./m)));}
vec3 di(vec3 c,float w){return mix(c,mix(vec3(${INK_RGB.map(v => (v / 255).toFixed(3))}),c*${DRAWN_SHADE.toFixed(3)},${DRAWN_TINT.toFixed(3)}),w);}
vec3 mn(vec3 p){vec3 i=floor(p),f=p-i;return textureLod(Gr,(i+f*f*(3.-2.*f)+.5)/${GRAIN}.,0.).rgb-.5;}
float ml(float d,float w,float pw){float u=max(w,1.6*pw);return(1.-smoothstep(0.,u,d))*w/u;}
float ms(float d,float s,float pw){return ml(d*s,.055*s,pw);}
#define FD(k)(1.-smoothstep(.15,.33,pw*(k)))
#define PLATE(q)textureLod(Pl,(q)/${PLATES}.,0.).r
void mt(float L,vec3 P,float pw,vec3 dx,vec3 dy,vec2 dL,inout vec3 c,inout float h,inout vec2 R,inout float ah,inout float gw){
pw=max(pw,1e-4);
vec3 p=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*P,a=mn(p*.23),b=vec3(0),d=b,e=b,g=b;
float fb=FD(1.7),fg=FD(5.5),fd=FD(19.),fe=FD(60.);
if(fb>0.)b=fb*mn(p*1.7+a*2.);
if(L>${VANES}&&L<-.5){
float t=(L-(${VANES}))/${SLOT},k=floor(t),j=floor(k/${WAYS}.),an=(k-j*${WAYS}.)*${(Math.PI * 2) / WAYS};
float W=vec4(${WIDTHS})[int(j)],f=(t-k-.5)/${SWAY},s=abs(f)*W,sd=sign(f)*9.+k,u,v;vec2 w=vec2(cos(an),sin(an));u=dot(P.xz,w);v=u-.55*s-.45*s*s/W;
pw=max(length(vec2(dot(dx.xz,w),dot(dy.xz,w))-.9*sign(f)*W*dL/${SLOT * SWAY}),1e-4);
float q=min(.05*W,.16),sh=smoothstep(q,q*1.5,s),x1=v*1.3,i1=floor(x1),t1=x1-i1,x2=v*9.+1.4*mn(vec3(v*4.,sd,.5)).x,i2=floor(x2),t2=x2-i2,g1=FD(1.3),g2=FD(9.);
float r1=vh(vec2(i1,sd)),r2=vh(vec2(i2,sd)),far=smoothstep(.1+.6*r1,1.,abs(f));
float l1=ml(min(t1,1.-t1)/1.3,.015+.05*far,pw)*far,l2=ml(min(t2,1.-t2)/9.,.008+.014*r2,pw)*g2*(.25+r2)*smoothstep(0.,.5,mn(vec3(i2,s*1.7,sd)).x+.6);
float n0=g1*(r1-.5+.5*(t1-.5))*smoothstep(0.,2.6*pw,min(t1,1.-t1)),n2=g2*(r2-.5+.6*(t2-.5))*smoothstep(0.,18.*pw,min(t2,1.-t2)),n4=FD(70.)*mn(vec3(v*70.,s*2.,sd)).x;
float bar=smoothstep(0.,.3,mn(vec3(v*.75,k,.5)).x)*smoothstep(.1,.5,s);
c*=1.+.3*a.z+sh*(.25*n0+.22*n2+.35*n4);
c=mix(c,c*vec3(.6,.6,.7),.45*bar);
c=mix(c,c*vec3(.42,.33,.28),.65*smoothstep(.05,.35,a.y+.5*b.y+.2*n0));
c*=(1.-.7*l1*sh)*(1.-.4*l2*sh);
h+=sh*(.04*g1*t1*(1.-t1)+.012*g2*t2*(1.-t2)+.0016*n4);R=vec2(.26+.12*n2,22.);
float D=length(P-E);ah=clamp((.27+.2*n0+.25*n2+.5*l1)*(1.-.4*abs(f)),.1,1.);ah=mix(ah,.85,smoothstep(45.,130.,D))*(.35+.65*smoothstep(.5,4.,D));return;}
if(fg>0.)g=fg*mn(p*5.5+b);
if(fd>0.)d=fd*mn(p*19.);
if(fe>0.)e=fe*mn(p*60.);
if(${is(BONY)}){
float pl=PLATE(p*.55+b*.25),q=(1.-smoothstep(0.,.3,pl))*smoothstep(-.3,.15,b.x+a.y),st=smoothstep(.02,.5,a.x+.35*b.x+.2*g.x+.22*q);
float c1=ms(pl,.9,pw)*smoothstep(.02,.3,a.z+.4*b.y),c2=ms(PLATE(p*3.1+b+3.),.16,pw)*smoothstep(.12,.45,b.z+a.x);
float po=smoothstep(.2,.44,d.y+.3*g.y);
c*=1.+.45*a.z+.28*b.z+.34*g.z+.28*d.x+.35*e.x;
c=mix(c,c*vec3(.68,.53,.38),.8*st);
c*=(1.-.75*c1)*(1.-.6*c2)*(1.-.28*po);
h+=.03*min(pl,.4)+.04*b.y+.012*g.y+.007*d.x+.002*e.y-.01*c1-.002*c2-.005*po;R=vec2(.18-.1*st,24.);
if(abs(L-(${BLOCKY}))<.001)c=di(c,${DRAWN_INK.block.toFixed(3)}*FD(2.)*ip(P,dx,dy,${INK_BLOCK}.,pw).a);}
else if(${is(STONY)}){
float cy=(P.y-${ASHLAR.y.toFixed(3)})/${ASHLAR.h.toFixed(3)},ci=floor(cy),cu=(P.x+P.z)/${ASHLAR.block.toFixed(3)}+.5*mod(ci,2.)+.23*mod(ci,3.),bi=floor(cu);
float jy=min(cy-ci,1.-cy+ci)*${ASHLAR.h.toFixed(3)},jx=min(cu-bi,1.-cu+bi)*${ASHLAR.block.toFixed(3)},jd=min(jx,jy),fj=FD(${(1 / ASHLAR.h).toFixed(2)});
float jn=max(ml(jy,.022,pw),ml(jx,.022,pw))*fj,tb=mn(vec3(ci*3.1,bi*1.7,5.)).x,ed=smoothstep(.14,.0,jd)*fj;
c*=1.+.3*a.z+.2*b.z+.3*g.z+.25*d.x+.3*e.x+.3*tb*fj;
c*=(1.-.6*jn)*(1.-.12*ed);
c=di(c,${DRAWN_INK.stone.toFixed(3)}*fj*textureLod(Ik,vec2(cu/${INK_BLOCKS}.,cy/${INK_COURSES}.),max(0.,log2(pw*${(INK_TILE / INK_COURSES / ASHLAR.h).toFixed(1)}))).r);
h+=.012*g.y+.006*d.x+.002*e.y-.015*jn-.008*ed;R=vec2(.14,20.);}
else if(${is(IRONY)}){
float ru=smoothstep(.02,.3,a.x+.6*b.x+.5*g.x+.3*d.x),pl=PLATE(p*2.6+a),pi=smoothstep(.16,.3,d.y)*ru;
c*=1.+.4*a.z+.5*b.z+.4*g.z+.4*d.z+.4*e.z;
c=mix(c*1.1,vec3(.27,.13,.065)*(1.+.9*b.y+.8*d.x+.7*e.x),.75*ru);
c*=1.-.45*pi;
vec2 ik=ip(P,dx,dy,${INK_IRON}.,pw).gb*FD(2.);
c=mix(mix(c,c*${SCRATCH_LIFT[0].toFixed(2)}+${SCRATCH_LIFT[1].toFixed(3)},${DRAWN_INK.scratch.toFixed(3)}*ik.x),vec3(${RUST_INK.map(v => v.toFixed(3))})*(1.+.6*b.y),${DRAWN_INK.rust.toFixed(3)}*ik.y);
h+=.02*min(pl,.5)*(1.-ru)*FD(2.6)+.01*d.x*ru+.003*e.x-.01*pi;R=mix(vec2(.75,36.),vec2(.06,8.),ru);}
else if(${is(FLESHY)}){
vec3 q=p+b*.18;float fi=FD(9.)*mn(vec3(P.x,P.y*.12,P.z)*9.+b).x,ve=ms(PLATE(q*.9),.55,pw)*smoothstep(-.3,0.,a.y+.4*b.x);
c*=1.15+.5*a.z+.5*b.z+.4*g.z+1.1*fi+.4*d.x;
c=mix(c,vec3(.68,.2,.16),.75*ve);
h+=.03*b.y+.025*fi+.004*d.x+.02*ve;R=vec2(.7,50.);}
else if(${is(HORNY)}){
float f1=FD(6.)*mn(vec3(P.x*6.,P.yz*.5)+b).x,f2=FD(26.)*mn(vec3(P.x*26.,P.yz*1.3)).x,cr=smoothstep(.2,.3,f2)*smoothstep(-.1,.2,b.x);
c*=1.+.4*a.z+.15*b.z+.7*f1+.5*f2+.2*d.x;
c=mix(c,c*vec3(.62,.5,.4),.6*smoothstep(0.,.45,a.x+.3*b.x+.5*f1))*(1.-.4*cr);
h+=.02*b.y+.03*f1+.008*f2-.004*cr;R=vec2(.35,34.);ah=.45;}
else if(abs(L-(${BASALT}))<${HEAT + 0.001}){
float ht=clamp((L-(${BASALT}))/${2 * HEAT}+.5,0.,1.),p1=PLATE(p*.28+a*.5),p2=PLATE(p*1.15+b*.7+5.),s1=p1*3.6,s2=p2*.87;
float c1=ml(s1,.07+.12*ht,pw),c2=ml(s2,.02+.03*ht,pw)*FD(1.15),hot=smoothstep(.05,.5,ht+.45*a.x+.3*b.y-.1),cr=max(c1,.7*c2);
float fl=hot*(.85+.15*sin(T*1.9+a.x*23.+b.z*9.)),gl=cr*fl,ha=fl*(1.-smoothstep(0.,.5+.6*ht,s1))*(.25+.35*ht);
c*=1.+.35*a.z+.3*b.z+.3*g.z+.25*d.x+.2*e.x;
c=mix(c,c*vec3(1.35,1.3,1.25),.6*smoothstep(.05,.45,a.y+.5*b.x-.3*ht));
c=mix(c*(1.-.55*cr)+vec3(.5,.1,.02)*ha,vec3(1.15,.36,.07)*(.8+.5*ht),gl);
gw=max(gw,min(1.,gl+.45*ha));
h+=.035*min(p1,.35)+.012*min(p2,.3)*FD(1.15)-.035*c1-.01*c2+.008*g.y+.003*d.y;R=vec2(.1+.08*ht,16.);}
else if(abs(L-(${MOLTEN}))<.004){
vec3 q=P+vec3(-.35,1.8,0)*T;float k1=PLATE(q*.13+a*.5),k2=PLATE(q*.55+b*.6+3.),op=smoothstep(.1,.45,a.x+.6*b.y),cu=smoothstep(.05,.2,k1)*(1.-.75*op);
float se=ml(k1*7.7,.35,pw),sp=smoothstep(.12,.0,k2)*FD(.55);
vec3 hot=vec3(1.25,.42,.06)*(1.+.2*sin(T*2.1+a.x*15.)),cr=vec3(.16,.045,.025)*(1.+.6*b.z+.4*g.x);
c*=mix(hot,cr,cu*(1.-.8*sp))+vec3(.35,.12,.02)*se;
gw=max(gw,1.-.85*cu*(1.-.8*sp));h+=.04*cu*(1.-se);R=vec2(.25,24.);}
else if(${is(GILT)}){
float ta=smoothstep(0.,.3,a.x+.5*b.x+.5*g.x+.2*d.x),pl=PLATE(p*1.5+a);
c*=1.+.2*b.z+.2*g.z+.2*d.x+.3*e.x+.26*(min(pl,.5)-.3);
float se=ms(pl,.33,pw);
c=mix(c,c*vec3(.5,.4,.36),.7*ta)*(1.-.45*se);
h+=.02*min(pl,.4)*FD(1.5)+.004*d.y*ta+.0012*e.y-.004*se;R=mix(vec2(1.1,70.),vec2(.2,14.),ta);}
else{
float br=FD(40.)*mn(vec3(P.x,P.y*.04,P.z)*40.).x,bl=FD(7.)*mn(vec3(P.x,P.y*.05,P.z)*7.).x,ni=smoothstep(.2,.32,d.x);
c*=1.+.3*a.z+.3*b.z+.5*br+.6*bl;
c=mix(c,c*vec3(.55,.4,.34),.6*smoothstep(.05,.3,a.x+.5*b.x+.5*bl));
h+=.001*br-.006*ni;R=vec2(.9+br,50.);}}
`;
