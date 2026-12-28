// The searchlights in the scene's shader, on the fort alone (Decor.shader of its chunk): the pools on what
// the beams meet, the beams in the air and the lenses' glow. Sl holds for each lamp its head and its
// shadow map's slot in M and D (-1: out, or out of view), then for each its pool's middle and radius.
//
// The pool is the rule's own test (shared/infiltration/pools.ts inBeam()) a pixel at a time: slq() says how
// far from the pool's middle the light through a point comes down, and the rule's radius cuts it. The walls
// cut it by a depth map of the still scenery seen from the lamp, its near end at the lamp's rim as the
// rule's line of sight. No body casts a shadow there: the rule lets none hide the player.
//
// The beam is summed along the pixel's ray, from the eye to what the pixel shows: nothing to enter or to
// pop, and what stands in front hides it. In the air it goes from the lens to the pool, a cone with
// level sections, so the ray meets it at the roots of one quadratic; BEAM_STEPS points between them, at equal
// angles seen from the lamp (more of them near it, where the air is brightest).
import type { SceneryShader } from '../../render/scenery/types';
import { SHADOW } from '../../render/constants';
import {
  BEAMS,
  BEAM_AIR,
  BEAM_COLOR,
  BEAM_LENS,
  BEAM_MOST,
  BEAM_STEPS,
  LENS,
  MAP_BIAS,
  POOL_EDGE,
  POOL_FLAT,
  POOL_LIGHT,
  POOL_RING,
} from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${x}`);
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(',')})`;

/**
 * Metres from the pool's middle m where the light of the lamp a through p comes down on the pool's level:
 * inBeam()'s sum. Scalars alone, so that the test runs this very text (search.test.ts).
 */
export const CONE = `float h=a.y-p.y,k=h>.001?(a.y-m.y)/h:1e4,x=a.x+(p.x-a.x)*k-m.x,z=a.z+(p.z-a.z)*k-m.z;return sqrt(x*x+z*z);`;

const HEAD = `uniform vec4 Sl[${2 * BEAMS}];
float slq(vec3 a,vec3 m,vec3 p){${CONE}}
float sls(float s,vec3 p,float o){vec4 q=M[int(s)]*vec4(p,1);vec3 u=q.xyz/max(q.w,1e-3)*.5+.5;
if(q.w<.6||max(abs(u.x-.5),abs(u.y-.5))>.5)return 1.;
if(o<=0.)return texture(D,vec4(u.xy,s+1.,u.z-${MAP_BIAS.toFixed(6)}));
float v=0.;for(int j=0;j<4;j++)v+=texture(D,vec4(u.xy+(vec2(j&1,j>>1)*2.-1.)*o,s+1.,u.z-${MAP_BIAS.toFixed(6)}));return v*.25;}
vec3 slb(vec3 d,float zf){vec3 c=vec3(0);
float g=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));
for(int i=0;i<${BEAMS};i++){float w=Sl[i].w;if(w<0.)continue;
vec3 a=Sl[i].xyz,m=Sl[i+${BEAMS}].xyz,o=E-a;float H=a.y-m.y,r=Sl[i+${BEAMS}].w,b=-dot(o,d),c2=max(dot(o,o)-b*b,0.),s=0.;
vec2 k=(m.xz-a.xz)/H,uo=o.xz+k*o.y,ud=d.xz+k*d.y;
float ks=(r-${f(BEAM_LENS)})/H,Ro=${f(BEAM_LENS)}-ks*o.y,Rd=-ks*d.y,A=dot(ud,ud)-Rd*Rd,B=dot(uo,ud)-Ro*Rd,C=dot(uo,uo)-Ro*Ro;
if(abs(A)<1e-5)A=1e-5;
float q=B*B-A*C;
if(q>0.){q=sqrt(q);float dy=abs(d.y)<1e-5?1e-5:d.y,y0=-o.y/dy,y1=(-H-o.y)/dy,l0=max(min(y0,y1),0.),l1=min(max(y0,y1),zf),e0=(-B-q)/A,e1=(-B+q)/A;
if(A>0.){l0=max(l0,e0);l1=min(l1,e1);}else if(Rd>0.)l0=max(l0,e0);else l1=min(l1,e1);
if(l1>l0){float cc=sqrt(max(c2,.3)),t0=atan(l0-b,cc),t1=atan(l1-b,cc),v=0.;
for(int j=0;j<${BEAM_STEPS};j++){float l=b+cc*tan(mix(t0,t1,(float(j)+.25+.5*g)/${f(BEAM_STEPS)}));vec2 u=uo+ud*l;float R=max(Ro+Rd*l,.05),p=max(1.-dot(u,u)/(R*R),0.);v+=p*sls(w,E+d*l,0.);}
s=(t1-t0)*v*${f(BEAM_AIR / BEAM_STEPS)};}}
s=${f(BEAM_MOST)}*(1.-exp(-s/${f(BEAM_MOST)}));
if(b>0.&&zf>b-.75){float fr=max(dot(normalize(m-a),normalize(o)),0.),rr=${f(LENS.r)}+${f(LENS.grow)}*b,x=c2/(rr*rr),fw=fr*fr*smoothstep(0.,.3,fr);
s+=fw*(${f(LENS.glow)}*exp(-x*2.5)+.22/(1.+x*x))*smoothstep(30.,8.,x)+${f(LENS.dazzle)}*smoothstep(r*1.1,r*.8,slq(a,m,E-vec3(0,${f(LENS.eye)},0)))*(.6*exp(-x*.35)+.4*exp(-x*.06));}
c+=s*${v3(BEAM_COLOR)};}
return c;}
`;

/** The pools, before the scene's lights: each adds to the light l and the highlight sp of the pixel at P. */
const LIT = `for(int i=0;i<${BEAMS};i++){
float q=slq(Sl[i].xyz,Sl[i+${BEAMS}].xyz,P),fw=min(fwidth(q),.5),r=Sl[i+${BEAMS}].w,e=max(${f(POOL_EDGE)},fw*.75);
if(Sl[i].w<0.||g>0.||q>=r+e)continue;
vec3 d=normalize(Sl[i].xyz-P);float nd=max(dot(m,d),0.)*smoothstep(0.,.12,dot(n,d));
if(nd<=0.)continue;
float w=(1.-smoothstep(r-e,r+e,q))*(1.+${f(POOL_RING.k)}*smoothstep(r-${f(POOL_RING.w)},r-${f(POOL_RING.w / 2)},q))*mix(smoothstep(0.,.1,nd),nd,${f(1 - POOL_FLAT)});
w*=sls(Sl[i].w,P+n*.03,${(0.75 / SHADOW).toFixed(6)});
l+=${v3(POOL_LIGHT)}*w;sp+=${v3(POOL_LIGHT)}*w*pow(max(dot(m,nz(d+V)),0.),R.y);}
`;

/** The beams over the pixel's colour, in the vision's own colours when it is on. */
const OVER = `{vec3 sd=P-E;float sn=max(length(sd),1e-3);sd=slb(sd/sn,sn);
#ifdef VISION
if(Vn>0)sd=hv(sd);
#endif
o.rgb+=sd;}
`;

/** What the fort's chunk brings to the scene's shaders. */
export const FORT_SHADER: SceneryShader = {
  uniforms: ['Sl'],
  glsl: { head: HEAD, lit: LIT, over: OVER, skyGlow: 's+=slb(d,1e3);\n' },
};

/** The same with a dress's own sky (fort/dress/). */
export const skied = (sky: string): SceneryShader => ({
  ...FORT_SHADER,
  glsl: { ...FORT_SHADER.glsl, skyGlow: `${sky}${FORT_SHADER.glsl!.skyGlow}` },
});
