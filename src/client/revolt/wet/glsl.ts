// The insurgent city's wet night in the scene's fragment shader (render/shader/frag.ts), under REVOLT, so that
// no other map compiles a line of it: asphalt, damp, puddles and neon. Everything is told from where a pixel
// is, not from its vertices: what faces up at the roads' height is road, and paint, soot and patches on it wear
// with it. Nothing is rendered twice: a puddle follows one ray a pixel through a list of boxes and lights.
import { PUDDLES } from '../street/data';
import { PODIUM as FOOT, STOREY, WARM, COOL } from '../towers/data';
import { INDEX } from '../../highline/surface/ids';
import { PLATES } from '../../render/textures';
import { ROADS, ROAD_LOW } from '../../../shared/revolt/data';
import { DAMP, SHEEN, SIGN_STEP, SKIDS, STREAK, TAR, TEMPER, THROWN, TRACKS, WATER } from './data';
import { gainOf } from './seen';
import type { Glow, Seen } from './seen';
import type { Sign } from './signs';

const f = (x: number) => x.toFixed(4);
const vec = (...v: number[]) => `vec${v.length}(${v.map(f).join(',')})`;
/** A constant array of the shader, one row at least. */
const rows = (name: string, all: number[][], n: number) => {
  const own = all.length ? all : [Array.from({ length: n }, () => 0)];
  return `const vec${n} ${name}[${own.length}]=vec${n}[](${own.map(v => vec(...v)).join(',')});\n`;
};
/** Signs a test of their box covers at least, and the height over which none lights anything. */
const [NEST, TOP] = [3, 9];
/** Metres across the city, corner to corner, at most. */
const ACROSS = 200;
const size = (all: readonly unknown[]) => Math.max(1, all.length);

/** What the city's shader is made of. */
export interface Wet {
  signs: readonly Sign[];
  boxes: readonly Seen[];
  glows: readonly Glow[];
}

/** `all` halved across the longer side of its plan. */
const halved = <T>(all: readonly T[], at: (t: T) => readonly [number, number]): [T[], T[]] => {
  const wide = (k: 0 | 1) =>
    Math.max(...all.map(t => at(t)[k])) - Math.min(...all.map(t => at(t)[k]));
  const k = wide(0) < wide(1) ? 1 : 0;
  const row = [...all].sort((a, b) => at(a)[k] - at(b)[k]);
  return [row.slice(0, row.length >> 1), row.slice(row.length >> 1)];
};

/** The nearest of the boxes along a puddle's ray: rvb() of each, under tests of the box round `NEST` and up (see nested()). */
const met = (all: readonly { b: Seen; i: number }[]): string => {
  const plan = [0, 1, 2, 3].map(k =>
    k % 2
      ? Math.max(...all.map(({ b }) => b.plan[k])) + 0.01
      : Math.min(...all.map(({ b }) => b.plan[k])) - 0.01,
  );
  const inner =
    all.length > NEST
      ? halved(all, ({ b: { plan: w } }) => [w[0] + w[1], w[2] + w[3]])
          .map(met)
          .join('')
      : all.map(({ b, i }) => `rvb(${vec(...b.plan)},${f(b.top)},${i},p,iv,b,x,id);`).join('\n');
  return `if(rvn(${vec(...plan)},${f(Math.max(...all.map(({ b }) => b.top)) + 0.01)},p,iv,b)){${inner}}\n`;
};

/** How far off a ray a glow of radius `r` shows, in plan: rvg()'s sx under the root of 6, from across the city. */
const aside = ({ r }: Glow) => Math.sqrt(6) * (r + STREAK.wide * ACROSS) + 0.01;

/** The glows a puddle's ray passes: rvg() of each, under tests of the plan they show over. */
const shone = (all: readonly { g: Glow; i: number }[]): string => {
  const edge = (k: 0 | 2, way: 1 | -1) =>
    way * Math.max(...all.map(({ g }) => way * g.at[k] + aside(g)));
  const inner =
    all.length > NEST
      ? halved(all, ({ g }) => [g.at[0], g.at[2]])
          .map(shone)
          .join('')
      : all
          .map(
            ({ g, i }) =>
              `rvg(${vec(...g.at, g.r)},${vec(...g.rgb.map(c => c * gainOf(g)))},${f(g.kind)},${f(i)},p,az,r.y,b,c);`,
          )
          .join('\n');
  return `if(rvf(${vec(edge(0, -1), edge(0, 1), edge(2, -1), edge(2, 1))},p.xz,ia)){${inner}}\n`;
};

/**
 * After the noises. rvk(): how lit the sign `i` is now (data.ts TEMPER). rvp(): how far inside water the
 * ground at `q` is, under 0 past the shore. rvm(): what a ray from `p` along `r` meets, its boxes (rvb()) then its
 * lights (rvg()), over the sky `k`; rvn() and rvf() tell whether it can meet a group of them. rvl(): adds what the sign `i` at `a` throws on `p` to the light and the highlights.
 */
const HEAD = ({ boxes, glows }: Wet) => `#ifdef REVOLT
const int RVP=${size(PUDDLES)};
const int RVT=${size(SKIDS)};
${rows(
  'rvD',
  boxes.map(b => [...b.rgb, b.top]),
  4,
)}${rows(
  'rvP',
  PUDDLES.map(([x, z, a, b]) => [x, z, 1 / a, 1 / b]),
  4,
)}${rows(
  'rvT',
  SKIDS.map(([x, z, a]) => [x, z, Math.cos(a), Math.sin(a)]),
  4,
)}${rows(
  'rvU',
  SKIDS.map(([, , , l, bend, gauge]) => [l, bend, gauge]),
  3,
)}float rvs(float w,float i,float s){
if(w<${f(TEMPER.steady)})return 1.;
if(w<${f(TEMPER.dips)})return h3(vec3(i,s,7.))<.07?.35:1.;
float b=floor(s/9.);
if(w<${f(TEMPER.buzz)})return h3(vec3(i,b,9.))<.35?(h3(vec3(i,s,11.))<.62?${f(TEMPER.dead)}:.6):.84+.16*h3(vec3(i,s,15.));
return h3(vec3(i,b,13.))<.3&&h3(vec3(i,s,17.))<.45?.7:${f(TEMPER.dead)};}
float rvk(float i){float w=h3(vec3(i,3.,1.)),q=T*(.6+.4*h3(vec3(i,4.,2.)))/${f(TEMPER.slot)}+37.*h3(vec3(i,5.,2.)),s=floor(q);
return mix(rvs(w,i,s-1.),rvs(w,i,s),smoothstep(0.,${f(TEMPER.ramp)},q-s))*(1.-.04*sin(T*(5.+6.*w)+i));}
float rvp(vec2 q,float road){float v=-1.;
for(int i=0;i<RVP;i++)v=max(v,1.-length((q-rvP[i].xy)*rvP[i].zw));
v+=${f(WATER.wander)}*(vn(q*1.7+3.)-.5)+.16*(vn(q*5.3)-.5)+.05*(vn(q*17.)-.5);
return max(v,road*1.1*(.62*vn(q*.55+11.)+.3*vn(q*1.9+5.)+.08*vn(q*9.)-${f(WATER.films)}));}
bool rvn(vec4 w,float h,vec3 p,vec3 iv,float b){vec3 a=(vec3(w.x,-1.,w.z)-p)*iv,e=(vec3(w.y,h,w.w)-p)*iv,u=min(a,e),v=max(a,e);
float s=max(max(u.x,u.y),u.z);return s<=b&&min(min(v.x,v.y),v.z)>=max(s,0.);}
void rvb(vec4 w,float h,int i,vec3 p,vec3 iv,inout float b,inout float x,inout int id){vec3 a=(vec3(w.x,-1.,w.z)-p)*iv,e=(vec3(w.y,h,w.w)-p)*iv,u=min(a,e),v=max(a,e);
float s=max(max(u.x,u.y),u.z);if(s>0.&&(s<b||s==b&&i<id)&&min(min(v.x,v.y),v.z)>=s){b=s;id=i;x=step(u.z,u.x);}}
bool rvf(vec4 w,vec2 p,vec2 iv){vec2 a=(w.xz-p)*iv,e=(w.yw-p)*iv,u=min(a,e),v=max(a,e);return min(v.x,v.y)>=max(max(u.x,u.y),0.);}
void rvg(vec4 g,vec3 k,float id,float n,vec3 p,vec2 az,float ry,float b,inout vec3 c){vec3 d=g.xyz-p;float l=length(d);if(l>b+1.||dot(az,d.xz)<=0.)return;
float z=g.w/l,sx=(az.x*d.z-az.y*d.x)/(l*(z+${f(STREAK.wide)})),sy=(ry-d.y/l)/(z+${f(STREAK.tall)}),q=sx*sx+sy*sy;if(q>6.)return;
c+=k*(.55*exp(-q)+.6*exp(-5.*q))*(id>.5?rvk(id):id<-.5?1.:.75+.5*vn(vec2(T*5.,n*9.)));}
vec3 rvm(vec3 p,vec3 r,vec3 k){
vec3 iv=1./(r+1e-5),c=k;float b=1e4,x=0.;int id=-1;
${boxes.length ? met(boxes.map((b, i) => ({ b, i }))) : ''}if(id>=0){vec3 q=p+r*b;c=rvD[id].rgb;
if(rvD[id].w>20.&&q.y>${f(FOOT)}){float fi=float(id),y=q.y/${f(STOREY)},fl=floor(y),a=(x>.5?q.z:q.x)+fl*7.,ro=floor(a/3.),h=h3(vec3(ro,fl,fi)),pn=h3(vec3(a,fl,fi+40.));
y-=fl;a=fract(a);c+=k*.55;
float lit=step(h,.16+.3*h3(vec3(fl,fi,3.)))*step(.12,pn)*smoothstep(0.,.2,a)*smoothstep(1.,.8,a)*smoothstep(.02,.3,y)*smoothstep(.84,.56,y);
c=mix(c,mix(${vec(...WARM)},${vec(...COOL)},step(.72,h3(vec3(fi,1.,5.))))*(.85+1.05*h3(vec3(ro,fl,fi+80.))),lit);}
c=mix(F.rgb,c,exp(-F.a*b));}
float lr=max(length(r.xz),1e-4);vec2 az=r.xz/lr,ia=1./(az+1e-5);
${glows.length ? shone(glows.map((g, i) => ({ g, i }))) : ''}return c;}
void rvl(vec3 a,vec3 k,float i,vec3 p,vec3 m,vec3 v,float e,inout vec3 l,inout vec3 sp){vec3 d=a-p;float q=dot(d,d);if(q>=${f(THROWN.reach ** 2)})return;
float b=1.-q/${f(THROWN.reach ** 2)};d/=max(sqrt(q),1e-3);vec3 u=k*rvk(i)*b*b/(.5+.35*q);
l+=u*max(dot(m,d)*.85+.15,0.);sp+=u*${f(THROWN.streak)}*pow(max(dot(m,nz(d+v)),0.),e);}
#endif
`;

const [avenue, south] = ROADS;
const mid = (r: readonly number[], a: number) => `(${f((r[a] + r[a + 1]) / 2)})`;
const [GROUND_LOW, GROUND_TOP] = [ROAD_LOW - 0.02, 0.035];

/**
 * Before the bump: the sign's pixels by its temper; on the ground its damp (rvd), its water (rvw), whether it
 * is road (rvr), then the road's own surface in `c` and its relief in `h`. Fine grain fades as a pixel covers it.
 */
const SURFACE = `#ifdef REVOLT
float rvw=0.,rvd=0.,rvr=0.;
if(L<-2.002&&L>-2.5)c=c*rvk(floor((-2.-L)/${f(SIGN_STEP)}+.5))+.012;
if(N.y>.9&&P.y<${f(GROUND_TOP)}&&P.y>${f(GROUND_LOW)}&&g<1.){vec2 q=P.xz;
bool rvo=abs(L+1.)<.004;rvr=step(P.y,${f(ROAD_LOW / 2)});
if(rvo||rvr>.5||ak==${INDEX.ROOF}||ak==${INDEX.PODIUM}){
float v=rvp(q,rvr),wn=vn(q*.37+40.)*.6+vn(q*1.3+9.)*.4;
rvw=smoothstep(0.,.09,v);rvd=max(smoothstep(-.45,.02,v),smoothstep(.3,.62,wn)*mix(.6,1.,rvr));
if(rvr>.5&&rvo){
float fa=1.-smoothstep(.3,1.,pw*${f(TAR.grit)}),fb=1.-smoothstep(.3,1.,pw*${f(TAR.lump)}),g1,g2;{vec2 qa=mat2(.8,-.6,.6,.8)*q,qb=mat2(.28,.96,-.96,.28)*q;g1=.55*vn(qa*${f(TAR.grit)})+.45*vn(qb*${f(TAR.grit * 1.37)}+3.);g2=.5*vn(qb*${f(TAR.lump)}+7.)+.5*vn(qa*${f(TAR.lump * 1.61)});}
c*=1.06+fa*(1.1*(g1-.5)+.9*smoothstep(.68,.85,g1))+fb*.45*(g2-.5)+.5*(vn(q*2.3)-.5);h+=fa*.0017*g1+fb*.0011*g2;
vec2 ps=${vec(TAR.cut.x, TAR.cut.z)},pc=floor(q/ps),pf=abs(q-(pc+.5)*ps)-ps*vec2(.3+.14*h3(vec3(pc,3.)),.26+.18*h3(vec3(pc,5.)));
if(h3(vec3(pc,31.))<${f(TAR.cut.share)}){float e=max(pf.x,pf.y)+.03*(vn(q*6.)-.5);c*=mix(1.,.72,smoothstep(.01,-.01,e));float sm=smoothstep(.022+pw,.008,abs(e+.02*(vn(q*2.3)-.5)))*smoothstep(.2,.45,vn(q*1.9+13.));c*=1.-.6*sm;rvd=max(rvd,sm);}
float ck=textureLod(Pl,vec3((q+.12*vec2(vn(q*3.),vn(q*3.+9.)))*${f(TAR.cracks.per / PLATES)},.37),0.).r,cm=smoothstep(${f(TAR.cracks.share)},${f(TAR.cracks.share + 0.12)},vn(q*.31+21.)*.7+vn(q*1.1)*.3),cw=${f(TAR.cracks.wide)};
float cp=pw*${f(TAR.cracks.per)};ck=(1.-smoothstep(cw*.35,cw+cp,ck))*cm*smoothstep(.34,.6,vn(q*2.7+5.))*clamp(cw/max(cp,1e-4),0.,1.);c*=1.-.7*ck;h-=.0016*ck;
vec2 rs=q.x<${f(avenue[1])}?vec2(q.x-${mid(avenue, 0)},q.y):vec2(q.y-${mid(south, 2)},q.x),tr=q.x<${f(avenue[1])}?${vec(...TRACKS.avenue)}:${vec(...TRACKS.south)};
float ta=abs(rs.x+.14*(vn(vec2(rs.y*.25,3.))-.5)),tw=min(abs(ta-tr.x),abs(ta-tr.y)),tk=smoothstep(${f(TRACKS.half * 1.6)},${f(TRACKS.half * 0.4)},tw)*(.5+.5*vn(rs.yx*vec2(.4,2.)));
c*=1.-.3*tk;h*=1.-.5*tk;rvd=max(rvd,.75*tk);
for(int i=0;i<RVT;i++){vec2 d=q-rvT[i].xy,w=rvT[i].zw;float a=dot(d,w),l=rvU[i].x;if(a<0.||a>l)continue;
float o=w.x*d.y-w.y*d.x-rvU[i].y*a*a;o=abs(abs(o-rvU[i].z*.5)-rvU[i].z*.5);
c*=1.-.72*smoothstep(.1,.06,o)*smoothstep(0.,1.2,a)*smoothstep(l,l-.3,a)*(.65+.35*step(.3,fract(o*28.)))*(.55+.45*vn(vec2(a*1.1,float(i)*7.)));}
}
c*=mix(1.,rvr>.5?${f(DAMP.road)}:${f(DAMP.walk)},rvd);h*=1.-rvw;
}}
#endif
`;

/** After the highlight's row R: damp, then a film of water. */
const SPEC = `#ifdef REVOLT
if(rvd+rvw>0.)R=mix(mix(R,rvr>.5?${vec(...SHEEN.road)}:${vec(...SHEEN.walk)},rvd),${vec(...SHEEN.film)},rvw);
#endif
`;

interface Numbered {
  s: Sign;
  /** Its number (wet/signs.ts). */
  i: number;
}

/**
 * The calls of rvl() for `all`, halved across their longest side until `NEST` are left, each half under a test of the box its
 * light reaches: a pixel meets a few tests and the signs near it. A loop over every sign on every pixel took some
 * 3 ms of a 19 ms frame (2027-01-01).
 */
const nested = (all: readonly Numbered[]): string => {
  const [lo, hi] = [Math.min, Math.max].map(m =>
    [0, 1, 2].map(k => m(...all.map(({ s }) => s.at[k]))),
  );
  const mid = vec(...lo.map((v, k) => (v + hi[k]) / 2));
  // A centimetre more than the light reaches: the numbers written are rounded.
  const half = vec(...lo.map((v, k) => (hi[k] - v) / 2 + THROWN.reach + 0.01));
  const k = [0, 1, 2].reduce((a, b) => (hi[b] - lo[b] > hi[a] - lo[a] ? b : a));
  const row = [...all].sort((a, b) => a.s.at[k] - b.s.at[k]);
  const inner =
    all.length > NEST
      ? [row.slice(0, row.length >> 1), row.slice(row.length >> 1)].map(nested).join('')
      : all
          .map(
            ({ s, i }) =>
              `rvl(${vec(...s.at)},${vec(...s.rgb.map(c => c * THROWN.gain))},${f(i)},P,m,V,R.y,l,sp);`,
          )
          .join('\n');
  return `if(all(lessThan(abs(P-${mid}),${half}))){${inner}}\n`;
};

/** Before the lights: what the signs throw, on walls and ground alike, streaked on what shines. */
const LIT = ({ signs }: Wet) => {
  const near = signs
    .map((s, k) => ({ s, i: k + 1 }))
    .filter(({ s }) => s.at[1] < TOP + THROWN.reach);
  return near.length ? `#ifdef REVOLT\nif(g<1.&&P.y<${f(TOP)}){${nested(near)}}\n#endif\n` : '';
};

/** Once the pixel is lit, before the haze (and after the pixel mode's bands, which must not cut a reflection): the water over the ground. */
const MIRROR = `#ifdef REVOLT
if(rvw>0.){vec2 q=P.xz;float ra=${f(WATER.ripple)}*(1.-.7*smoothstep(8.,30.,D));
vec3 rn=normalize(vec3(ra*(2.*vn(q*2.3+T*.16)+vn(q*7.1-T*.3)+.5*vn(q*23.+T*.5)-1.75),1,ra*(2.*vn(q*2.3+31.-T*.13)+vn(q*7.1+17.+T*.25)+.5*vn(q*23.+40.-T*.5)-1.75))),rr=reflect(-V,rn);rr.y=abs(rr.y)+.004;
c=mix(c,c*${f(WATER.deep)}+rvm(P,rr,K1(rr,0.))*mix(${f(WATER.least)},1.,pow(clamp(1.-V.y,0.,1.),3.)),rvw);}
#endif
`;

/** The GLSL of the wet night at each of its places (render/scenery/types.ts FragHook). */
export const wetGlsl = (w: Wet) => ({
  noise: HEAD(w),
  surface: SURFACE,
  spec: SPEC,
  lit: LIT(w),
  fog: MIRROR,
});
