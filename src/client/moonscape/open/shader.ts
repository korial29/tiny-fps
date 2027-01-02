// The open Tranquility's own regolith, over the hand-made map's shaders (../shader.ts): what a fighter
// sees of it from his eye, 1.7 m over a wide flat ground (the user, 2026-12-23). Its numbers are in
// data.ts GRAIN and PEBBLES. Nothing of it is compiled in another map's programs.
import type { SceneryShader } from '../../render/scenery/types';
import { MOON_HEAD, MOON_STONE } from '../glsl';
import { MOON_SHADER } from '../shader';
import { SWELL } from '../regolith';
import { GRAIN, PEBBLES, PEBBLE_STEPS } from './data';

const f = (v: number) => v.toFixed(3);

/**
 * pb(): the stone that hides the ground at `p` from an eye along `v` (up, unit), one at most in each
 * square of `S` metres, round and half sunk. The ray climbs from the ground toward the eye through the
 * squares it crosses, so a stone stands up in the view and keeps its shape however flat the look: the
 * tile's grain, painted on the ground, draws out into streaks. rgb: its normal; a: how much of the
 * pixel it covers, none once it is two or three pixels wide. `tn`: its tone; `sh`: the ground's shade at its foot.
 * pz: how much of the pixel stones cover, read again at RIM.
 */
const PEBBLE = `#ifdef MOON
float pz=0.;
vec4 pb(vec2 p,vec3 v,vec3 sun,float S,vec2 R,float px,out float tn,out float sh){
vec2 q=p/S,d=v.xz,o=q;vec4 r=vec4(0);tn=1.;sh=1.;float t=0.;px/=S;
for(int j=0;j<${PEBBLE_STEPS};j++){
vec2 i=floor(o+d*(t+1e-4));vec3 h=hs(vec3(i,S*91.)),g=hs(vec3(i,S*37.));float a=mix(R.x,R.y,h.z*h.z)/S;
if(g.x<${f(PEBBLES.share)}){vec2 c=i+a+(1.-2.*a)*h.xy;float on=smoothstep(1.4,3.,a/px);
if(j==0){vec2 w=q-c+sun.xz/sun.y*a*.45;sh=1.-.4*on*smoothstep(1.45,.6,length(w)/a);}
vec3 m=vec3(c.x-o.x,a*.05,c.y-o.y),n=m-v*dot(m,v);float l=length(n);
float b=dot(m,v)+sqrt(max(a*a-l*l,0.));
if(l<a&&b>0.){float k=on*smoothstep(a,a-px,l);r=vec4((v*b-m)/a,k);tn=mix(${f(PEBBLES.tone[0])},${f(PEBBLES.tone[1])},g.y);}}
vec2 e=(i+step(0.,d)-o)/(d+vec2(1e-5));t=min(e.x,e.y);
if(t*v.y>1.25*R.y/S)break;}
return r;}
#endif
`;

/** Before the craters: the tile's tone and height calmed where the view grazes the ground near the eye. */
const CALM = `#ifdef MOON
vec3 pv=normalize(E-P);float pd=length(E-P),pt=smoothstep(.8,.95,normalize(N).y),pk=${f(GRAIN.calm)}*pt*smoothstep(${f(GRAIN.steep[1])},${f(GRAIN.steep[0])},pv.y)*(1.-smoothstep(${f(GRAIN.far[0])},${f(GRAIN.far[1])},pd));
if(pk>0.){t.rgb=mix(t.rgb,textureLod(S,vec3(0,0,L),9.).rgb*${SWELL},pk);t.a=mix(t.a,.5,pk);}
#endif
`;

/** After them: the stones, two sizes, the small ones first; on level faces only, for pb() takes the ground for flat (they drew spikes on the banks' crests). */
const STREWN = `#ifdef MOON
if(pt>0.&&pd<${f(PEBBLES.far[1])}){float px=max(min(length(dFdx(P)),length(dFdy(P))),1e-4),pf=smoothstep(.96,.98,abs(nz(cross(dFdx(P),dFdy(P))+1e-12).y))*smoothstep(.05,.1,pv.y)*(1.-smoothstep(${f(PEBBLES.far[0])},${f(PEBBLES.far[1])},pd)),tn,sh;
${PEBBLES.sizes
  .map(
    ({
      side,
      r,
    }) => `{vec4 b=pb(P.xz,pv,O,${f(side)},vec2(${r.map(f).join(',')}),px,tn,sh);b.a*=pf;pz=max(pz,b.a);
t.rgb*=mix(1.,sh,pf);t.rgb=mix(t.rgb,textureLod(S,vec3(0,0,L),9.).rgb*tn,b.a);t.a=mix(t.a,.5,b.a);cg=mix(cg,b.xyz-normalize(N),b.a*${f(PEBBLES.round)});}`,
  )
  .join('\n')}}
#endif
`;

/** No bump on a stone nor on the pixels beside it: the height's screen-space step there drew a broken black rim. */
const RIM = `#ifdef MOON
f*=1.-step(.01,pz+fwidth(pz));
#endif
`;

export const OUTPOST_SHADER: SceneryShader = {
  ...MOON_SHADER,
  glsl: {
    ...MOON_SHADER.glsl,
    head: MOON_HEAD + PEBBLE,
    surface: RIM,
    stone: CALM + MOON_STONE + STREWN,
  },
};
