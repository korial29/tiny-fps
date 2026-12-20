import { TEX } from '../../../shared/types';
import { MIRROR_BOXES } from './mirrors';
import { BRUSH_GLSL, BRUSH_HL, BRUSH_MIRROR, WOOD_GLSL } from '../../gun/flak/glsl';
import { SATIN_GLSL, WOOD_GLSL as RISER_WOOD_GLSL } from '../../ninja/glsl';
import {
  CARD_BASE,
  CARD_STEP,
  CHITIN,
  TUBE,
  GILT,
  GLOSS,
  SHINE,
  HAND_GRAIN,
  HAND_MARK,
  WEAVE,
  TWILL,
} from '../../mesh';
import { MAX_LIGHTS } from '../lights';
import {
  CHITIN_GREY,
  CHITIN_HUE,
  CHITIN_SHINE,
  CHITIN_SPEC,
  TUBE_BLUE,
  TUBE_CREST,
  TUBE_TINT,
} from '../../xeno/data/common';
import { STEEL_GLSL, STEEL_SHEEN, STEEL_SPEC } from '../../ninja/steel';
import { CLAY_GLSL, CLAY_SHEEN, TWINE_GLSL } from '../../ninja/bomb/glsl';
import { N as PRINT_TEXELS, SPAN } from '../prints';
import { FADE_DEPTH, FADE_FRAG_HEAD, FADE_PIXEL } from '../../instances/glsl';
import { CUT_HEAD, CUT_PIXEL } from '../cut/glsl';
import { DULL } from '../../hulk/paint';
import { LAYERS, PLATES, SIZE } from '../textures';
import { BOOT_LAYER, MAX_TINTS, SHADOW, TILE } from '../constants';
import { fold, hook } from '../scenery/registry';
import type { Decor } from '../scene';
import {
  EASE,
  FOG_AT,
  FY_LAND,
  HAZE,
  HEAD,
  LIGHT,
  NOISE,
  SHADE,
  SPECS,
  SPEC_OF,
  SUN,
  VISION_HEAD,
  VISION_PIXEL,
  GLOW,
  PIXEL_LIGHT,
  PIXEL_OUT,
  PIXEL_SKY,
  clearSky,
} from './pieces';
import { BANDS, PITCH, PLEATS, QUILT, RELIEF, SEAM } from './tuning';

// s: 1 on a texture, 0 on a flat colour. g: lava (which also drifts)
// and layers -2 and -3, which glow: no light, no shade. Layer -3 is smoke: grey C.x (and C.w for
// blue), its opacity C.y, fading where it is seen edge-on (z), alpha to coverage; it casts no shadow. The texture's alpha is a height: its screen-space derivatives tilt the normal
// (bump mapping without tangents), faded out as a pixel covers more than a texel or two so the
// mipmapped relief does not shimmer. n is the surface normal, m the bumped one. y: the brush tint,
// which colours the daylight (ambient and sun) but not the highlights. l: the light, the hemisphere
// ambient (H[0..2]: from the sky above, from the sides, bounced from below) plus the sun (O toward
// it, X its colour, W the matrix of its shadow layer 0) plus every other light, then eased toward 2
// (e) so many beams on one wall do not burn it white; sp: the specular sum, added after the colour
// is lit. A: position and range, B: direction and cone (-9 on a point: no cone), K: colour and
// shadow slot (-1: none; slot k is layer k + 1), M: the slots' matrices. DEPTH (fragOf()) is the depth passes' own
// program: no colour, only the smoke and the layers that cast no shadow discarded. Y > 0 is the sky, from the colours in H[3] (zenith) and H[4] (horizon): a gradient, a
// haze band, the sun's disc and glow, bright enough to bloom (K0, the sky along a direction; the glow
// scattered by the air, so it fades with a dark horizon: the moon keeps a tenth of it). The
// glass layer adds K0 along the reflected view r, strong at a grazing angle (Fresnel, fr), after the
// lighting. A glossy shell (GLOSS) gets a clear coat: a pale sheen at a grazing angle and where it
// faces up, less in the sun's shadow. Gold (GILT) turns partly into the sky's brightness along r times its colour. Polished metal (SHINE) turns partly into that reflection (k), tinted by its colour and
// dark where r looks down at the ground, with a sharp bright streak where it mirrors just above the
// horizon. On a texture C.w is 2 * the brush's tint index + its light (see level); G is the
// palette. On stone (the regolith) the tile is fetched twice at offsets drawn from a 9 m value noise
// (vn) and blended by it, so no two patches repeat, darkened on slopes; its tone then varies by noise
// computed here at 11, 4, 1.6 and 77 m (no second fetch of the tile, whose period showed on far
// hills), and with distance it fades to the tile's mean colour and a flat height, so the horizon
// carries shading and no pattern. Where a texel spans more than a pixel the two fetches turn bicubic
// (bc(): a B-spline in four bilinear taps, bqw() its weights), as does every read of the footprints'
// map (bp()): LINEAR's slope steps at each texel, and the bump lit each one as a square (the user,
// 2026-11-26). There three octaves of value noise at 2.7, 1.2 and 0.55 cm add the grain the tile is
// too coarse to hold, each faded out before its cells shrink under 3 pixels. No NaN may leave it: the bloom's blurs spread one into a flat grey
// rectangle (the user, 2026-11-12). So every pow() has a base in [0, 1] (two unit vectors' dot can
// round past 1 where a face looks straight at the eye) and nz() normalises the half vectors, which
// can vanish. F: fog colour and
// density, U the height the fog layer is anchored at: the density is
// F.a * (1 + FOG_LAYER * exp(FOG_RISE * (U - y))) at height y, integrated along the view ray in closed
// form (x is the climb along it, times FOG_RISE; the branch is its limit at 0). D and x are bounded
// (FOG_FAR, FOG_CLIMB): where a thin face only grazes a pixel's samples, P is extrapolated to the
// pixel's centre, kilometres off, and exp(-x) overflowed to infinity; times the moon's density of 0
// that is NaN (a grey rectangle over its horizon for a frame, the user 2026-11-13). Vn switches on
// the xenomorph's vision: the world and the sky grey-blue (xv), the fog 60 %
// thinner; the Vn - 1 enemies in Ve (feet and height) glow orange and take no fog (ht), on what lies
// inside their cylinder: their bodies. Through a wall (the user, 2026-11-16) one whose chest and
// head a brush hides (a negative Ve.w, hidden() on the CPU) glows as a soft orange column (xr) on
// what hides him: the view ray through the pixel, on past it, passes within his cylinder. One in
// sight gets no through-wall glow. Gp pulses over the full geometry of a glory kill target; Fu tints a
// runner with a double damage running a light red, glowing red at his edges: his team's colour still shows.
// The map's own GLSL goes at the places named by hook() and fold() (render/scenery/types.ts
// FragHook), what its chunk brings (Decor.shader) under its own define: frag(d) for the map's Decor d.
// MATTER is defined by a map's own materials (Decor.matter), which mt() gives to the pixels of their layers;
// it may make a pixel glow (g), as Seraphfall's lava and the cracks of its basalt.
// The xenomorph's chitin (CHITIN) keeps its plates and grain over the shoulders too: a patch round
// the joints went without them, and the deltoids grown out of the body read as glossy pads stuck on
// (the user, 2026-12-10: "better integrated with the rest of the body").
/** Metres from the eye where the mirrors begin to fade to the sky, and where they end. */
export const MIRROR_NEAR = [30, 55];

// The mirrors in FRAG (MIRROR): Bx holds the map's boxes near the eye, one a row, three texels each (min, max,
// albedo), and rt() finds the nearest box on a ray: its distance (1e4: none), its row and the face's normal.
// mw is what the reflection weighs on a pixel: the glass 30 to 100 %, the steel 20 to 70 %, more at a grazing
// angle. mf keeps it near the eye, fading out by MIRROR_NEAR[1] m: the skyline's glass is far and flat, and would
// trace a ray a pixel for nothing. rt() loops to the constant MIRROR_BOXES, the most rows the upload sends, and
// breaks at Bn: a loop bounded by the uniform cost up to 28 ms a frame on Metal (#612, the vision's loop).
export const frag = (d: Decor) => `#version 300 es
${HEAD}${FADE_FRAG_HEAD}#ifdef PRINTS
uniform sampler2D Fp;uniform vec2 Fc;
#endif
#ifdef MIRROR
uniform highp sampler2D Bx;uniform int Bn;
float rt(vec3 o,vec3 d,out int i,out vec3 n){vec3 q=1./d;float b=1e4;i=-1;n=vec3(0);for(int j=0;j<${MIRROR_BOXES};j++){if(j>=Bn)break;vec3 a=(texelFetch(Bx,ivec2(0,j),0).xyz-o)*q,e=(texelFetch(Bx,ivec2(1,j),0).xyz-o)*q,u=min(a,e),v=max(a,e);float s=max(max(u.x,u.y),u.z);if(s>0.&&s<b&&min(min(v.x,v.y),v.z)>=s){b=s;i=j;n=-sign(d)*step(u.yzx,u.xyz)*step(u.zxy,u.xyz);}}return b;}
#endif
#ifdef DEPTH
void main(){if(C.z<-2.5||(C.z<-1.3595&&C.z>-1.3895))discard;
${FADE_DEPTH}}
#else
#ifdef FLESH
#define FL(x) x
#else
#define FL(x) 0.
#endif
#ifdef LAND
#define LD(x) x
#else
#define LD(x) 0.
#endif
${VISION_HEAD}${SPECS}${EASE}vec3 hs(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
return mix(mix(mix(hs(i).x,hs(i+vec3(1,0,0)).x,f.x),mix(hs(i+vec3(0,1,0)).x,hs(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(hs(i+vec3(0,0,1)).x,hs(i+vec3(1,0,1)).x,f.x),mix(hs(i+vec3(0,1,1)).x,hs(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
float cp(float d){return 1.4*d*exp(-2.*d*d)-1.3*(d-1.)*exp(-8.*(d-1.)*(d-1.));}
float ca(float d){return 1.-.18*exp(-2.*d*d)+.12*exp(-8.*(d-1.)*(d-1.));}
${hook('head', d)}${fold('fy', `${FY_LAND}\n`, d)}vec3 K1(vec3 d,float px);
vec3 K0(vec3 d,float px){
vec3 s=K1(d,px);
${hook('skyGlow', d)}${hook('sky', d)}return s;}
vec3 K1(vec3 d,float px){
${fold('clearSky', clearSky(hook('stars', d)), d)}}
${NOISE}
//CITY_HEAD
${hook('noise', d)}void bqw(vec2 u,float n,out vec2 g0,out vec2 a,out vec2 b){vec2 p=u*n-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.;g0=w0+w1;a=(i-.5+w1/g0)/n;b=(i+1.5+(f3/6.)/(1.-g0))/n;}
vec4 bc(sampler2DArray s,vec2 u,float l,float n){vec2 g,a,b;bqw(u,n,g,a,b);return mix(mix(textureLod(s,vec3(b,l),0.),textureLod(s,vec3(a.x,b.y,l),0.),g.x),mix(textureLod(s,vec3(b.x,a.y,l),0.),textureLod(s,vec3(a,l),0.),g.x),g.y);}
#ifdef PRINTS
vec4 bp(vec2 u){vec2 g,a,b;bqw(u,${PRINT_TEXELS}.,g,a,b);return mix(mix(textureLod(Fp,b,0.),textureLod(Fp,vec2(a.x,b.y),0.),g.x),mix(textureLod(Fp,vec2(b.x,a.y),0.),textureLod(Fp,a,0.),g.x),g.y);}
#endif
//MATTER
${CUT_HEAD}void main(){
${CUT_PIXEL}${FADE_PIXEL}#ifdef ORB
${hook('orb', d)}#else
vec3 kd=Y>.5?normalize(P):-normalize(E-P);float kp=length(fwidth(kd)),fa=Y;
${hook('skyFade', d)}vec3 gk=fa>.002?K0(kd,kp):vec3(0);
${PIXEL_SKY}if(Y>.5){o=vec4(gk,1);
#ifdef VISION
if(Vn>0)o.rgb=hv(o.rgb);
#endif
return;}
if(fa>=1.&&C.z>-1.3){o=vec4(gk,1);return;}
float L=C.z,s=step(0.,L),I=floor(C.w*.5),g=step(abs(L-${TEX.LAVA}.),.5)+step(L,-1.5);
${hook('own', d)}vec4 t=texture(S,vec3(C.xy/${TILE}.+vec2(g*T*.01,0),max(L,0.)));
//CITY_PIXEL
#ifdef PRINTS
vec2 pro=abs(P.xz-Fc.xy);float prw=1.-smoothstep(${SPAN / 2 - 3}.,${SPAN / 2 - 0.5},max(pro.x,pro.y)),prk=0.,prh=0.;
if(prw>0.){vec4 prm=bp(P.xz/${SPAN}.);prk=(1.-prm.r)*prw;prh=((prm.r-1.)*.05+prm.a*.02*prm.r)*prw;}
#endif
float ks=LD(step(abs(L-${TEX.STONE}.),.5));vec3 cg=vec3(0);
if(ks>.5){
vec2 uv=C.xy/${TILE}.,gx=dFdx(uv),gy=dFdy(uv);float q=vn(C.xy*.11)*8.,iq=floor(q),mg=1.-smoothstep(.6,1.,${SIZE}.*max(length(gx),length(gy)));
vec2 ua=uv+sin(vec2(3,7)*iq),ub=uv+sin(vec2(3,7)*(iq+1.));vec4 ta=vec4(0),tb=vec4(0);
if(mg<1.){ta=textureGrad(S,vec3(ua,L),gx,gy);tb=textureGrad(S,vec3(ub,L),gx,gy);}
if(mg>0.){ta=mix(ta,bc(S,ua,L,${SIZE}.),mg);tb=mix(tb,bc(S,ub,L,${SIZE}.),mg);}
t=mix(ta,tb,smoothstep(.2,.8,q-iq-.1*dot(ta.rgb-tb.rgb,vec3(1))));
if(mg>0.){float px=${TILE}.*max(length(gx),length(gy));vec2 r=C.xy;mat2 m=mat2(.8,-.6,.6,.8);
float d0=(vn(r*37.)-.5)*smoothstep(3.,6.,.027/px);r=m*r;float d1=(vn(r*83.+3.)-.5)*smoothstep(3.,6.,.012/px);r=m*r;float d2=(vn(r*181.+7.)-.5)*smoothstep(3.,6.,.0055/px);
t.a+=mg*(.027*d0+.012*d1+.0055*d2)*${(0.25 / RELIEF).toFixed(3)};t.rgb*=1.+mg*(.16*d0+.12*d1+.1*d2);}
float fd=smoothstep(25.,140.,length(P-E)),n1=(vn(C.xy*.09)+.5*vn(C.xy*.23+7.)+.25*vn(C.xy*.61+3.))/1.75-.5,n2=vn(C.xy*.013+11.)-.5;
t.rgb=mix(t.rgb,textureLod(S,vec3(0,0,L),9.).rgb,.2+.8*fd)*(1.+.42*n1+.5*n2);
t.a=mix(t.a,.5,fd);
t.rgb*=mix(.6,1.,smoothstep(.72,.97,normalize(N).y));
${hook('stone', d)}}
${hook('rock', d)}vec3 c=mix(vec3(C.xy,C.w),t.rgb,s);
vec3 n=normalize(normalize(N)+cg),dx=dFdx(P),dy=dFdy(P),a=cross(dy,n),b=cross(n,dx);
float sc=step(-1.497,L)*step(L,-1.443)*step(-.49,Wa)*step(Wa,-.02),hz=sc*clamp((-Wa-.04)/.43,0.,1.),kb=FL(max(clamp(-(L+1.)/.06,0.,1.)*step(-1.08,L)*step(L,-.5),hz)),pw=max(length(dx),length(dy));
float f1=kb*(1.-smoothstep(.35,1.,pw*1500.)),f2=kb*(1.-smoothstep(.35,1.,pw*600.)),f3=kb*(1.-smoothstep(.35,1.,pw*180.));
float pore=0.,n6=0.,n18=0.,n9=0.;
if(kb>0.){pore=smoothstep(.62,.86,n3(Rp*1500.));float ma=n3(Rp*65.)-.5,mb=n3(Rp*24.+7.)-.5,md=.09*ma+.07*mb;
c*=1.+kb*(md*vec3(1,1.15,1.2)+max(-mb,0.)*vec3(.035,-.02,-.025))+f2*.07*(n3(Rp*600.+5.)-.5)-f1*.05*pore;n6=n3(Rp*600.);n18=n3(Rp*180.+3.);n9=n3(Rp*90.);
if(Rp.x>${HAND_MARK - 10}.)c*=1.+kb*(${HAND_GRAIN[0]}*(n6-.5)+${HAND_GRAIN[1]}*(n18-.5)-${HAND_GRAIN[2]}*pore);}
float sr=0.;
if(kb>0.){vec3 q=Rp,z=vec3(Ss*.731,Ss*1.37,Ss*.291);float fm=1.-smoothstep(.4,1.,pw*500.),hd=smoothstep(1.53,1.58,q.y),fa=smoothstep(.02,-.04,q.z)*hd;
vec3 mc=floor(q*28.),mh=hs(mc+z);float mo=fm*step(mh.x,.07)*smoothstep(.0011+.0011*mh.y,.0005,length(q-(mc+.25+.5*mh)/28.));
vec3 bc=floor(q*50.),bh=hs(bc+z*1.7);float bl=fm*fa*step(bh.x,.05)*smoothstep(.0018,.0003,length(q-(bc+.25+.5*bh)/50.));
vec3 fc=floor(q*170.),fh=hs(fc+z*1.3);float fk=fm*fa*smoothstep(.62,.8,hs(vec3(Ss,3.,7.)).x)*step(fh.x,.4)*smoothstep(.0012,.0004,length(q-(fc+.25+.5*fh)/170.));
vec2 u=vec2(atan(q.x,.005-q.z)*.085,q.y);
for(int i=0;i<2;i++){vec3 g=hs(vec3(Ss,float(i)*7.+1.,5.)),g2=hs(vec3(Ss,float(i)*7.+2.,9.));if(g.x>(i==0?.45:.15))continue;
vec2 o=vec2((g.y-.5)*.17,1.6+.1*g.z),e=vec2(cos(g2.x*6.28),sin(g2.x*6.28))*(.008+.012*g2.y),w=u-o;float t=clamp(dot(w,e)/dot(e,e),-1.,1.),d=length(w-e*t),wd=.0007+.0006*g2.z;
float k=hd*smoothstep(wd,wd*.3,d)*(1.-smoothstep(.85,1.,abs(t)))+hd*step(g2.y,.5)*step(fract(t*4.+.5),.18)*smoothstep(.003,.002,d)*smoothstep(.0012,.0006,d-.0012)*(1.-smoothstep(.7,.9,abs(t)));
sr=max(sr,k);}
c=mix(c,c*vec3(.45,.33,.28),mo*.85);c=mix(c,c*vec3(1.05,.72,.7),bl*.6);c=mix(c,c*vec3(.74,.58,.48),fk*.75);c=mix(c,c*vec3(1.18,.98,.98)+.025,sr*.8);}
float h=t.a*s*${RELIEF}+f1*-.00004*pore*(1.-sr)+f2*.00007*n6+f3*.0002*n18+.00012*sr,det=dot(dx,a);
${hook('height', d)}float Wq=step(3.5,Wa),Wb=Wa-4.*Wq;
${BRUSH_GLSL}
${WOOD_GLSL}
${SATIN_GLSL}
${RISER_WOOD_GLSL}
${CLAY_GLSL}
${TWINE_GLSL}
#ifdef NINJA
float nk=Wq*step(abs(L-(${GLOSS})),.02)*step(Wb,1.5),lz=nk*max(step(Rp.y,.6),step(.155,abs(Rp.x))*step(Rp.y,1.19)),qz=nk*(1.-lz)*smoothstep(1.,1.03,Rp.y);
if(lz>0.){float t=fract(Rp.y*${BANDS}.),fl=lz*(1.-smoothstep(.2,.6,max(length(dFdx(Rp)),length(dFdy(Rp)))*${BANDS}.));
c*=1.+fl*(.2*(1.-t)-.1-.5*smoothstep(.1,0.,t))+lz*.14*(n3(Rp*300.)-.5);h+=fl*.002*(1.-t)+lz*.00006*n3(Rp*500.);}
if(qz>0.){vec3 gx=dFdx(Rp),gy=dFdy(Rp),w3=abs(cross(gx,gy));vec2 q=(w3.x>max(w3.y,w3.z)?Rp.zy:w3.y>w3.z?Rp.xz:Rp.xy)*${QUILT}.,f=(fract(vec2(q.x+q.y,q.x-q.y))-.5)*3.1416;
float pz=cos(f.x)*cos(f.y),fq=qz*(1.-smoothstep(.2,.6,max(length(gx),length(gy))*${QUILT}.));
c*=1.+fq*(.3*pz-.15-.35*smoothstep(.1,0.,pz));h+=fq*.0014*pz;}
if(abs(L-(${TWILL}))<.004){vec3 q=Rp,q1=vec3(.8*q.x-.6*q.y,.6*q.x+.8*q.y,q.z),q2=vec3(.5*q.x+.87*q.y,q.z,-.87*q.x+.5*q.y);
float pw=max(length(dFdx(q)),length(dFdy(q))),fa=1.-smoothstep(.3,1.,pw*1400.),fb=1.-smoothstep(.3,1.,pw*500.);
float br=n3(q*vec3(45,1400,45))-.5,s1=smoothstep(.8,.86,n3(q1*vec3(18,520,18))),s2=smoothstep(.83,.88,n3(q2*vec3(520,16,16)+7.)),sc=max(s1,s2)*fb;
c*=1.+fa*.45*br+.2*(n3(q*30.)-.5);c=mix(c,c*2.1+.06,sc*.75);h+=fa*.00004*br-.00012*sc;}
${STEEL_GLSL}
#endif
float wa=FL(min(Wb,1.)*(step(abs(L-(${GLOSS})),.02)+step(abs(L-(${GILT})),.02))),ch=0.,gr=.5,sm=1.;
if(wa>0.){vec3 q=Rp*(1.+.8*step(2.5,Wb));float pw=max(length(dx),length(dy)),lowy=smoothstep(1.1,.25,q.y);
gr=n3(q*9.)*.6+n3(q*23.+3.)*.4;sm=.55+.9*n3(q*31.+9.);
float cv=max(clamp(length(fwidth(N))/max(pw,1e-5)*.02,0.,1.),step(1.5,Wb)*step(Wb,2.5)),ce=n3(q*140.)*.65+n3(q*420.+7.)*.35;
float zn=smoothstep(.35,.75,n3(q*5.+2.));ch=smoothstep(.87-.14*zn-.2*cv,.9-.14*zn-.2*cv,ce)*(1.-.85*smoothstep(.0006,.0025,pw));
vec3 cl=floor(q*45.),hh=hs(cl+.5),d=normalize(hs(cl+3.7)-.5),e=q-(cl+.2+.6*hh)/45.;float al=dot(e,d);
float sc=step(abs(al),.006+.007*hh.z)*step(hh.x,.4)*smoothstep(.0007,.0002,length(e-d*al))*(1.-smoothstep(.3,1.,pw*2500.));
c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.8,.68,.55)*(.55+.2*gr),(.3+.5*lowy)*smoothstep(.35,.75,gr));
c=mix(c,vec3(.07,.075,.08),ch);c=mix(c,vec3(.7,.7,.72),sc*(1.-ch)*.9);
h+=.00004*n3(q*900.)*(1.-smoothstep(.4,1.,pw*900.))-.00012*ch;}
float kt=FL(step(abs(L-(${CHITIN})),.005)),kg=1.;
if(kt>0.){vec3 q=Rp;float pw=max(max(length(dx),length(dy)),max(length(dFdx(Rp)),length(dFdy(Rp))));float fa=1.-smoothstep(.35,1.,pw*160.),fb=1.-smoothstep(.35,1.,pw*400.),fc=1.-smoothstep(.35,1.,pw*25.);
float ed=texture(Pl,mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*q*${(80 / PLATES).toFixed(4)}).r,gv=(1.-smoothstep(.02,.16,ed))*fa,gn=n3(q*380.)-.5,mo=n3(q*7.)*.6+n3(q*19.+5.)*.4;
c*=(1.+.3*(mo-.5)*fc)*(1.-.18*gv)*(1.+.1*gn*fb);
h+=fa*.00022*smoothstep(0.,.45,ed)+fb*.00005*gn;
kg=(1.-.5*gv)*(.5+mo);}
float kr=FL(step(abs(L-(${TUBE})),.005)),rr=0.;
if(kr>0.){float u=C.x*200.,fr=1.-smoothstep(.15,.4,fwidth(u));rr=smoothstep(.15,.6,abs(fract(u)-.5)*2.);
float tb=step(L,${TUBE_BLUE + 0.0015});c=mix(vec3(.3,.305,.315),vec3(${TUBE_TINT.join(',')}),tb)*mix(.8,.5+.75*rr,fr)*C.y+tb*fr*rr*rr*rr*vec3(${TUBE_CREST.join(',')});h+=fr*.0005*rr;rr=mix(.6,rr,fr);}
#ifdef NINJA
float kw=clamp((L+1.)/(${WEAVE}+1.),0.,1.)*step(-1.,L)*step(L,-.5);
if(kw>0.){vec3 gx=dFdx(Rp),gy=dFdy(Rp),w3=abs(cross(gx,gy));vec2 q=(w3.x>max(w3.y,w3.z)?Rp.zy:w3.y>w3.z?Rp.xz:Rp.xy)*${PITCH}.,i=floor(q),f=(q-i-.5)*3.1416;float fw=1.-smoothstep(.35,1.,max(length(gx),length(gy))*${PITCH}.),v=step(.5,mod(i.x+i.y,2.)),th=mix(cos(f.y)*(.55+.45*cos(f.x)),cos(f.x)*(.55+.45*cos(f.y)),v);
c*=1.+kw*(fw*(.9*th-.35+.25*(v-.5))+.3*(n3(Rp*35.)-.5));h+=kw*fw*.00035*th;}
if(Wq*step(abs(L-(${WEAVE})),.004)>0.){float an=atan(Rp.x,-Rp.z),y=Rp.y+.005*sin(an*3.+1.)+.003*sin(an*7.+2.)+.012*(n3(vec3(Rp.xz*9.,Rp.y*7.))-.5),t=fract(y*${PLEATS}.),pq=max(length(dFdx(Rp)),length(dFdy(Rp))),fl=1.-smoothstep(.2,.6,pq*${PLEATS}.),r=sin(t*3.1416),
st=fl*(1.-smoothstep(.25,.6,pq*${SEAM.per}.))*(1.-smoothstep(${SEAM.w},${SEAM.w}+pq,min(abs(t-${SEAM.at}),abs(t-${1 - SEAM.at}))/${PLEATS}.))*(1.-smoothstep(.26,.32,abs(fract(an*${SEAM.round.toFixed(1)})-.5)));
c*=(1.+fl*(.4*r-.22-.4*smoothstep(.14,0.,t)))*(1.-${SEAM.dark}*st);h+=fl*.004*r-.0003*st;}
float bz=step(${BOOT_LAYER - 0.025},L)*step(L,${BOOT_LAYER + 0.02});
if(bz>0.){float y=Rp.y,an=atan(Rp.z,abs(Rp.x)-.1),wz=smoothstep(.085,.1,y)*(1.-smoothstep(.2,.215,y)),t=fract(y*34.+an*.3183),fb=1.-smoothstep(.3,.8,max(length(dFdx(Rp)),length(dFdy(Rp)))*34.);
c*=1.+wz*fb*(.5*(1.-t)-.2-.6*smoothstep(.12,0.,t));h+=wz*fb*.0012*(1.-t);
float tie=smoothstep(.383,.387,y)*(1.-smoothstep(.399,.403,y)),sp=smoothstep(.0035,.001,abs(abs(Rp.x)-.089))*step(Rp.z,-.125)*step(y,.075);
c=mix(c,vec3(.2,.19,.18),tie*.8)*(1.-.8*sp);h+=tie*.0015-.001*sp;}
#endif
float ah=1.,kh=FL(step(-1.497,L)*step(L,-1.443)*smoothstep(.02,.12,(-1.45-L)/.04)*(1.-hz)),hp=max(length(dx),length(dy)),st=0.,st2=0.;
vec3 Tn=-nz((dFdx(L)*a+dFdy(L)*b)*sign(det));Tn=nz(Tn-n*dot(Tn,n));
if(kh>0.){for(int i=-3;i<=3;i++){vec3 q=P+Tn*float(i)*.011;st+=vn3(q*650.);st2+=vn3(q*200.+4.);}
st=clamp(.5+(st/7.-.5)*1.7,0.,1.);st2=clamp(.5+(st2/7.-.5)*2.6,0.,1.);
float hf=1.-smoothstep(.4,1.,hp*650.);st=mix(.5,st,hf);st2=mix(.5,st2,1.-smoothstep(.4,1.,hp*200.));
c*=.9+.16*st+.16*(st2-.5);
if(Wa<-.5&&Rp.y>.5)ah=1.-smoothstep(.94,1.,Rp.x+.08*(st-.5));}
float kc=FL(step(-1.3895,L)*step(L,-1.3595)),ac=1.,kx=max(kh,kc);
if(kc>0.){float cu=(${CARD_BASE}-L)*${(1 / CARD_STEP).toFixed(1)},ci=floor(cu),uu=(cu-ci-.02)/.96,kd=step(100.,ci)+step(200.,ci),x=uu*(kd<.5?10.:kd<1.5?7.:2.),ix=floor(x);
Tn=nz(cross(Tn,n));vec3 hq=hs(vec3(ci,ix,7.));
float d=abs(fract(x)-.5)*2.,wd=kd<.5?.65+.3*hq.x:kd<1.5?.2+.4*hq.x:.3+.3*hq.x,fw=max(fwidth(x)*2.,1e-3);
float vh=step(Wa,-.5),al=Rp.x,ln=1.-(kd<.5?.08:.2)*hs(vec3(ci,ix,3.)).x;wd*=1.-.8*vh*smoothstep(ln-.3,ln,al);
ac=clamp((wd-d)/fw+.5,0.,1.)*min(1.,max(wd/fw,kd>1.5?.45:0.))*(kd<.5?1.:step(.12,hq.y))*(kd<.5?.98:.92);
ac*=max(1.-vh*(smoothstep(ln-.03,ln,al)+step(1.5,kd)*(1.-smoothstep(0.,.1,al))),0.);c*=mix(1.,.84+.16*sin(3.1416*uu),step(.5,kd));
c*=.8+.4*hq.z;st=hq.z;st2=hq.y;}
float f=1.-smoothstep(.6,2.5,${SIZE / TILE}.*max(length(dFdx(C.xy)),length(dFdy(C.xy))));
//CITY_RELIEF
${hook('surface', d)}#ifdef MATTER
vec2 Rm=vec2(0),dL=vec2(dFdx(L),dFdy(L));if(L<-.5&&L>-.99||L<-1.1&&L>-1.5)mt(L,P,pw,dx,dy,dL,c,h,Rm,ah,g);
#endif
vec3 m=normalize(abs(det)*n-sign(det)*f*(dFdx(h)*a+dFdy(h)*b)+n*1e-9);
//CITY_NORMAL
float dm=step(abs(L-${TEX.STEEL + DULL}),.01);
${SPEC_OF}R=mix(R,SP[${LAYERS}],sc);if(kt>0.)R=vec2(${CHITIN_SPEC.toFixed(3)}*kg,${CHITIN_SHINE.toFixed(1)});if(kr>0.)R=vec2(.5*(.3+.7*rr),36.);${CLAY_SHEEN}
#ifdef NINJA
if(kfs>0.)R=vec2(${STEEL_SPEC.join(',')}.);
#endif
#ifdef MATTER
if(Rm.y>0.)R=Rm;
#endif
//CITY_SPEC
${hook('spec', d)}vec3 y=mix(vec3(1),G[int(min(I,${MAX_TINTS - 1}.))]*(C.w-2.*I),s),V=normalize(E-P),w=nz(n+m);
${SUN}
sd=mix(sd,.5*sqrt(max(1.-dot(Tn,O)*dot(Tn,O),0.))*smoothstep(-.3,.4,dot(n,O)),kx*.6);
vec3 wr=vec3(.38,.16,.1),sw=clamp((dot(m,O)+wr)/(1.+wr),0.,1.)*smoothstep(-.35,.1,dot(n,O));
${SHADE}
${LIGHT}
vec3 Hh=nz(O+V),T1=nz(Tn+m*(-.1+.12*(st-.5))),T2=nz(Tn+m*(.15+.12*(st-.5)));float d1=dot(T1,Hh),d2=dot(T2,Hh);
vec3 hl=kx*(1.-.7*sc)*X*sv*smoothstep(-.15,.35,dot(n,O))*(.08*pow(max(1.-d1*d1,0.),80.)*(.5+st)+.06*c/(dot(c,vec3(.3,.5,.2))+.02)*pow(max(1.-d2*d2,0.),14.)*(.3+1.4*st2*st));
${BRUSH_HL}
vec3 skp=kb*X*sv*sd*pow(max(dot(m,nz(O+V)),0.),90.)*(.07+.4*pow(clamp(1.-dot(n,V),0.,1.),5.))*(.6+.8*n9);
${hook('lit', d)}for(int i=0;i<${MAX_LIGHTS};i++){
if(i>=Q||g>0.)break;
vec3 d=A[i].xyz-P;float dd=dot(d,d),rr=A[i].w*A[i].w;
if(dd>=rr)continue;
float k=K[i].w,u=B[i].w;
d/=max(sqrt(dd),1e-4);
float nd=max(dot(m,d),0.);
if(nd<=0.)continue;
float w=1.-dd/rr;
w*=w*smoothstep(u,u+(1.-u)*.4,-dot(d,B[i].xyz))*nd;
if(w>0.&&k>=0.){
vec4 q=M[int(k)]*vec4(P+n*.03,1);q.xyz=q.xyz/q.w*.5+.5;
float v=0.;
for(int j=0;j<4;j++)v+=texture(D,vec4(q.xy+(vec2(j&1,j>>1)*2.-1.)*${0.75 / SHADOW},k+1.,q.z-.0005));
w*=v/4.;}
l+=K[i].rgb*w;
sp+=K[i].rgb*w*pow(max(dot(m,nz(d+V)),0.),R.y);}
c=c*mix(e(l),vec3(1.4),g)+e(sp*R.x*(1.-kx)*(1.-.75*max(kb,sc))*(1.-.2*kbr)*(.4+.6*mix(1.,t.a,s))+hl+skp);
vec3 r=reflect(-V,m),k=K1(r,0.);float fr=pow(clamp(1.-dot(m,V),0.,1.),4.);
c+=kb*k*(.01+.08*fr)*(.4+.6*sv);
${hook('reflect', d)}#ifdef MIRROR
vec3 kk=k;
float mw=step(abs(L-${TEX.GLASS}.),.5)*(.3+.7*fr)+step(abs(L-${TEX.STEEL}.),.5)*(1.-.75*dm)*(.2+.5*fr);
float mf=(1.-smoothstep(${MIRROR_NEAR[0]}.,${MIRROR_NEAR[1]}.,length(P-E)))*smoothstep(.05,.15,mw);
if(mf>0.&&Bn>0){int bi;vec3 bn;rt(P+m*.03,r,bi,bn);if(bi>=0)kk=mix(k,texelFetch(Bx,ivec2(2,bi),0).rgb*(K1(bn,0.)*.4+X*max(dot(bn,O),0.)*.8),mf);}
c+=kk*mw;
#else
c+=step(abs(L-${TEX.GLASS}.),.5)*k*(.1+.9*fr);
#endif
c=mix(c,k*(.4+c)*(.2+.8*smoothstep(-.1,.25,r.y)+1.6*exp(-abs(r.y-.12)*18.)),step(abs(L-(${SHINE})),.1)*(.35+.4*fr)*(1.-.85*kr)*(1.-${BRUSH_MIRROR.toFixed(2)}*kbr)*(1.-kst)*(1.-kwd));
if(kt+kr>0.)c=mix(c,dot(c,vec3(.3,.5,.2))*vec3(${CHITIN_HUE.join(',')}),${CHITIN_GREY.toFixed(3)});
c+=step(abs(L-(${GLOSS})),.02)*(.3*fr+.1*smoothstep(.2,.9,r.y))*(.3+.7*sv)*mix(1.,sm*(1.-ch),wa);
c+=wa*ch*X*sv*sd*pow(max(dot(m,nz(O+V)),0.),60.)*.5;
c=mix(c,c*(.5+2.2*dot(k,vec3(.3,.4,.3)))*(.3+.7*smoothstep(-.1,.25,r.y)+1.5*exp(-abs(r.y-.12)*18.)),step(abs(L-(${GILT})),.02)*(.45+.45*fr));
#ifdef NINJA
${STEEL_SHEEN}
#endif
${PIXEL_LIGHT}${FOG_AT},z=step(L,-2.5),ht=0.;
c.g=mix(c.g,c.r,z);
float xr=0.;vec3 fc=F.rgb;
${hook('fog', d)}${VISION_PIXEL}${GLOW}o=vec4(${HAZE},mix(1.,C.y*pow(abs(dot(n,V)),2.),z)*mix(1.,ac,kc)*ah);
${hook('glow', d)}${hook('over', d)}${PIXEL_OUT}#endif
}
#endif`;

/** The scene's uniforms. */
