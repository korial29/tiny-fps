// The storm in the landing's own fragment shader (render/shader/frag.ts), each piece at its place there
// (render/scenery/types.ts FragHook), beside Landfall's (landfall/glsl.ts): the overcast and its lightning,
// the swelling sea and the drops on it, what the rain wets. Under BEACH, so in the map's program alone.
import { BEACH_HEAD, BEACH_REFLECT, BEACH_SPEC, MIST, beachSurface } from '../landfall/glsl';
import { SLOPE, SWASH, glf } from '../landfall/water';
import { HILL, MUD_GLSL } from '../beachhead/trench/glsl';
import { LIFT } from '../landfall/data';
import { PIXEL_DEPTH, PIXEL_SEA, SEA_SHADE } from '../render/shader/pieces';
import { BREATH, GAP, UP } from './beam';
import { BEAM, BOLT, CLOUDS, RAIN, RINGS_ON_SEA, ROOFS, WET } from './data';
import { SWELL_GLSL } from './swell';

const pair = (v: readonly number[]) => v.map(glf).join(',');
const vec = (v: readonly number[]) => `vec3(${pair(v)})`;

/** The way the wind blows over the ground. */
const wind = Math.hypot(RAIN[0], RAIN[2]);
const WAY = [RAIN[0] / wind, RAIN[2] / wind];

/** rf(): how high what stands over (x, z) is, from the map of the roofs (pass.ts); under everything outside it. */
export const ROOF_GLSL = `uniform sampler2D Hm;
float rf(vec2 p){vec2 u=(p-vec2(${pair(ROOFS.at)}))/${glf(ROOFS.side)}+.5;return any(greaterThan(abs(u-.5),vec2(.499)))?${glf(ROOFS.low)}:${glf(ROOFS.high)}-${glf(ROOFS.high - ROOFS.low)}*textureLod(Hm,u,0.).r;}
`;

/**
 * Lg: the way to the strike (x, z), its flash on the scene, its seed; Lh: its bolt's own light, and how far it is; Rd: the
 * share of the rain drawn (0: none, no rings). fb(): the clouds' noise; zg(): how far aside the bolt is at the height h,
 * a line broken at three sizes; rg(): the ring of a drop in its square, its slope and its light.
 */
export const STORM_HEAD = `${BEACH_HEAD}#ifdef BEACH
uniform vec4 Lg;uniform vec2 Lh;uniform float Rd;
${ROOF_GLSL}${SWELL_GLSL}float vh(vec2 q);
float fb(vec2 p){return .52*vn(p)+.27*vn(p*2.13+3.)+.14*vn(p*4.31+7.)+.07*vn(p*8.9+1.);}
float zg(float h,float s){float r=0.,u,i;
${BOLT.bends.map(([cell, wide], k) => `u=h/${glf(cell)};i=floor(u);r+=${glf(wide)}*(mix(vh(vec2(i,s+${k}.)),vh(vec2(i+1.,s+${k}.)),u-i)-.5);`).join('')}return r;}
vec3 rg(vec2 q,float c,float w){vec2 i=floor(q/c),f=fract(q/c)-.5;float h=vh(i+3.),t=T*w+h*5.,k=mod(floor(t),64.);t=fract(t);
vec2 e=f-.44*(vec2(vh(i+k*1.7),vh(i.yx+k*2.3+9.))-.5);float l=length(e),a=exp(-pow((l-t*.27)*c/.016,2.))*(1.-t)*step(vh(i.yx+k),.8);return vec3(e/max(l,1e-3)*a,a);}
#endif
`;

/** The bolt: its trunk from the clouds to the sea, then its branches, thinner; each a pixel wide at least, in a faint halo. */
const STRIKE_GLSL = `if(Lh.x>0.){float f=dot(d.xz,Lg.xy);if(f>.2){float X=dot(d.xz,vec2(-Lg.y,Lg.x))/f*Lh.y,h=d.y/f*Lh.y,w=max(px*Lh.y/f*.7,1.),z=Lg.w*91.;
if(h>-9.&&h<${glf(BOLT.top)}&&abs(X)<420.){float x=abs(X-zg(h,z)),v=1.-smoothstep(w*.5,w*1.6,x),b;
${BOLT.branches
  .map(([from, down, aside], i) => {
    const [a, l] = [from * BOLT.top, down * BOLT.top];
    return `b=${glf(a)}-h;if(b>0.&&b<${glf(l)})v=max(v,(.75-.6*b/${glf(l)})*(1.-smoothstep(w*.35,w*1.2,abs(X-zg(${glf(a)},z)-b*${glf(aside)}-zg(h,z+${i + 1}7.)+zg(${glf(a)},z+${i + 1}7.)))));`;
  })
  .join('\n')}
s+=${vec(BOLT.rgb)}*Lh.x*(v+.1*exp(-x/22.))*smoothstep(${glf(BOLT.top)},${glf(BOLT.top * 0.8)},h)*exp(-Lh.y*.00022);}}}
`;

/**
 * The overcast in K0(): a low layer seen from under, torn into darker and paler rolls, that thins to the haze at the
 * horizon, where showers hang; its one gap, over the bunkers, stands in the world (BEAM); a strike lights it from inside, most round where it stands.
 */
const OVERCAST = `#ifdef BEACH
{float y=max(d.y,0.);vec2 q=d.xz/(y+.17),v=vec2(${pair(WAY)})*T*${glf(CLOUDS.drift)};
float a=fb(q*.6+v),b=fb(q*vec2(1.5,1.9)+a*2.2+v*1.7),t=.45*a+.55*b;
vec3 cl=mix(${vec(CLOUDS.dark)},${vec(CLOUDS.pale)},smoothstep(.28,.74,t));
if(d.y>.05){vec2 g=E.xz+d.xz/d.y*(${glf(BEAM.high)}-E.y)-vec2(${pair(GAP)});float r=length(g)/${glf(BEAM.gap)};
if(r<2.2){r+=(fb(g*.028+vec2(T*.012,5.))-.47)*3.4+(vn(g*.11)-.5)*.35;cl+=${vec(BEAM.rim)}*smoothstep(1.9,.8,r)*(.4+t);cl=mix(cl,${vec(BEAM.sky)},smoothstep(.95,-.3,r)*.9*${BREATH});}}
float az=atan(d.z,-d.x),sh=smoothstep(.45,.8,vn(vec2(az*3.5+T*.006,1.)))*smoothstep(.34,.02,y);
cl=mix(cl,H[4]*(1.-.12*sh),max(exp(-y*6.5),.4*sh));
if(Lg.z>0.){float al=max(dot(normalize(d.xz+1e-5),Lg.xy),0.);cl+=${vec(CLOUDS.glow)}*Lg.z*(.14+.85*pow(al,5.)*smoothstep(.95,.05,y))*(.35+1.1*t);}
s=mix(s,cl,smoothstep(-.06,0.,d.y));
${STRIKE_GLSL}}
#endif
`;

/**
 * The storm's sea in main(), as Landfall's (landfall/water.ts WATER, whose chop, swash and pixel seams it takes): on the
 * swell, whose slope tilts its normal and whose crests are paler, thinner and break into foam, the wind's streaks along
 * it, and the drops' rings near the eye, gone before a pixel holds one.
 */
const SEA = `{vec2 q=P.xz,sg;float sH;sw(q,C.x,sH,sg);float d=C.x+P.y-WATERLINE-${glf(LIFT)}-(${SWASH});if(d<0.)discard;
float ds=length(P-E),pf=length(fwidth(q)),fz=${MIST},fo;vec3 V=(E-P)/ds;
${SLOPE('q', 'ds', 'd')}
gd*=1.25;gd+=sg*(1.-smoothstep(2.,8.,pf));
float rk=Rd*(1.-smoothstep(${pair(RINGS_ON_SEA.fade)},pf))*smoothstep(0.,.12,d);vec3 ri=vec3(0);
if(rk>0.){${RINGS_ON_SEA.cells.map(([c, w], i) => `ri+=rg(q+${i * 7}.3,${glf(c)},${glf(w)});`).join('')}gd-=ri.xy*rk*.55;}
vec3 n=normalize(vec3(-gd.x,1,-gd.y));float fr=.02+.6*pow(clamp(1.-dot(n,V),0.,1.),5.);
${PIXEL_SEA}float fn=vn(q*1.7+vec2(T*.12,0))*vn(q*5.-vec2(T*.2,T*.07)),op=smoothstep(1.,4.,C.x);
vec2 wq=vec2(dot(q,vec2(${pair(WAY)})),dot(q,vec2(${glf(-WAY[1])},${glf(WAY[0])})));
float wf=vn(wq*vec2(.4,1.)-vec2(T*.5,0.))*.6+.4*vn(wq*vec2(1.3,3.1)-vec2(T*.8,3.)),wb=vn(wq*vec2(2.6,6.3)-vec2(T*.9,0.))*.6+.4*vn(wq*vec2(6.,14.));
fo=smoothstep(.03+.06*fn,0.,d)+.7*smoothstep(.3,.6,fn-.45*wb+.17+.3*sin(d*14.+T*.8+3.*vn(q*.3)))*(1.-smoothstep(.05,.55,d));
fo+=op*(smoothstep(.0,.3,wf*(.45+.95*sH)-.29-.42*wb)*.42+.2*smoothstep(.6,.8,vn(wq*vec2(.09,.9)+vec2(-T*.05,2.*wf)))*(1.-wb));
fo=min(fo,1.)*(1.-smoothstep(.3,1.2,pf)*.5);
${PIXEL_DEPTH}vec3 tr=exp(-SEA_TAKE*d*2.4);
if(Z>1.5){o=vec4(tr*(1.-fr)*(1.-fo)*(1.-fz),1);return;}
vec4 sq=W*vec4(P,1);sq.xyz=sq.xyz*.5+.5;
${SEA_SHADE}
vec3 lw=e(X*max(O.y,0.)*sv+H[0]),r=reflect(-V,n);r.y=abs(r.y)+.08;r=normalize(r);
vec3 sc=mix(SEA_NEAR,SEA_DEEP,1.-exp(-d*.3))*(.55+1.5*op*sH*sH)*lw*(1.-tr.g*tr.g);
vec3 c=(sc*(1.-fr)+min(K1(r,0.),1.)*fr)*(1.-fo)+(fo*.72+ri.z*rk*.16)*lw;
c=mix(c,F.rgb,fz);if(Vn>0)c=hv(c);o=vec4(c,1);return;}`;

/** The layers its own code shades: the sea alone, as the landing has no glass nor smoke. */
const OWN = `#ifdef BEACH
if(L<-4.5)${SEA}
#endif
`;

/**
 * What the rain wets (wt, 0 to 1 by how far up a face looks; none under a roof, rf(), read near the eye): darker, and
 * with pools on the sand (pd) where its grain drowns; on the mud, where its own water lies (mq). Then the sunbeam's light (BEAM) on the open ground round its
 * axis. Neither is on the runners (FLESH), as easy to make out as on a dry day.
 */
const SOAKED = `${beachSurface('', HILL)}#ifdef BEACH
${MUD_GLSL}float wt=0.,pd=0.;
#ifndef FLESH
{float wd=length(P-E),ot=wd<${glf(WET.shine[1])}?step(rf(P.xz+n.xz*.3)-.6,P.y):1.;
float up=smoothstep(.3,.8,n.y);c*=mix(1.,mix(${glf(WET.side)},${glf(WET.up)},up),ot*(1.-bw));
wt=ot*up*(1.-smoothstep(${pair(WET.shine)},wd));
if(wt>0.){pd=mk<1.?(1.-mk)*smoothstep(.56,.72,vn(P.xz*.45+4.)*.75+.25*vn(P.xz*1.9))*smoothstep(.93,.99,n.y):0.;pd=pd*(1.-.85*gm)+mq;h*=1.-.75*pd*wt;if(bs)bw=max(bw,wt*(.22+.6*pd));}
float bl=smoothstep(${pair(BEAM.above)},P.y)*(1.-smoothstep(${pair(BEAM.wide)},length(cross(P-${vec(BEAM.foot)},${vec(UP)}))));
if(bl>0.)c*=1.+bl*step(rf(P.xz+n.xz*.3)-.6,P.y)*mix(1.,${glf(BEAM.floor)},max(n.y,0.))*${BREATH}*${vec(BEAM.pool)};}
#endif
#endif
`;
const SHINY = `${BEACH_SPEC}#ifdef BEACH
if(!bs)R=mix(R,vec2(.3,70.),.7*wt);
#endif
`;
const MIRRORED = `${BEACH_REFLECT}#ifdef BEACH
if(bs)c=mix(c,min(k,1.)*.9,wt*pd*(.12+.6*fr));else c+=wt*min(k,1.)*(.03+.3*fr+.1*pd);
if(pd*wt*Rd>0.)c+=rg(P.xz,.31,1.9).z*pd*wt*(1.-smoothstep(${pair(RINGS_ON_SEA.fade)},length(fwidth(P.xz))))*.1*H[4];
#endif
`;

/** The pieces, by their place in the shader. */
export const STORM_GLSL = {
  head: STORM_HEAD,
  sky: OVERCAST,
  own: OWN,
  surface: SOAKED,
  spec: SHINY,
  reflect: MIRRORED,
};
