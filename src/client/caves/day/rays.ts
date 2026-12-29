// The sun in the caves, worked out by the map's own shader (rock/glsl.ts) from one shape a shaft (data.ts SHAFTS): a
// cylinder that leans the sun's way. It is the beam in the air, the pool of sun on the ground and all the sun a point
// may get, so the three always match. The renderer's shadow map alone let the sun into the rock (2026-12-28, "artefacts
// of shadow on the walls"): the skin is one sheet with nothing over it, a ray up from a wall went through its own sheet
// and out by the hollow rock; and the hole over the pit, 38 m of it, let none down.
import { CAVES } from '../../../shared/caves/level';
import { HALLS } from '../../../shared/caves/map.data';
import { BEAM, EXPOSURE, OPEN, SHAFTS, SUNLIT, SUNNY } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const { dir } = CAVES.sun;
/** Metres a beam goes sideways a metre up. */
const LEAN = `vec2(${f(dir[0] / dir[1])},${f(dir[2] / dir[1])})`;
const [first, great] = SHAFTS;
const { glade } = HALLS;

/**
 * cvq(): where p is across a shaft whose mouth is at m, along the sun. cvu(): the sun p gets, 0 to a shaft's gain,
 * given what the shadow map says of it (sh): soft at its edge, softer the further from the mouth; under the pit's hole
 * the map has no say. cvb(): the light the air of a shaft of radius r between two heights sends along the view d as far
 * as zf: (1 - q²/r²) between the two ends, Simpson's rule being exact on it; `q`: its middle there.
 */
export const SUN_GLSL = `vec2 cvq(vec3 p,vec3 m){return p.xz-m.xz-${LEAN}*(p.y-m.y);}
float cvp(vec3 p,vec3 m,float r,float lo){vec2 q=cvq(p,m);float a=atan(q.y,q.x),s=.2+.05*max(m.y-p.y,0.);
return (1.-smoothstep(r-s,r+s*.5,length(q)*(1.+.05*sin(a*3.+1.)+.035*sin(a*7.))))*step(lo,p.y);}
float cvu(vec3 p,float sh){float a=cvp(p,${v(first.mouth)},${f(first.r)},${f(first.foot - 1)})*(1.-smoothstep(${f(first.mouth[1])},${f(first.mouth[1] + 4)},p.y))*${f(first.gain)};
float b=p.y<${f(great.mouth[1])}?cvp(p,${v(great.mouth)},${f(great.r)},${f(great.foot - 1)})*${f(great.gain)}:step(max(abs(p.x-${f(great.mouth[0])}),abs(p.z-${f(great.mouth[2])})),7.);
vec2 o=abs(p.xz-vec2(${f(OPEN.at[0])},${f(OPEN.at[1])}))-vec2(${f(OPEN.r[0])},${f(OPEN.r[1])});
vec2 g=(p.xz-vec2(${f(glade.at[0])},${f(glade.at[1])}))/vec2(${f(glade.r[0])},${f(glade.r[1])});
b=max(b,max(step(${f(OPEN.y)},p.y)*max(1.-smoothstep(-.5,.5,max(o.x,o.y)),1.-smoothstep(${f(SUNNY - 0.02)},${f(SUNNY + 0.02)},length(g))),step(${f(OPEN.rim)},p.y)));return max(a,b*sh);}
float cvb(vec3 d,float zf,vec3 m,float r,float lo,float hi,out vec2 q){vec2 a=cvq(E,m),b=d.xz-${LEAN}*d.y;float A=max(dot(b,b),1e-5),B=dot(a,b),D=B*B-A*(dot(a,a)-r*r);q=a;if(D<=0.)return 0.;D=sqrt(D);
float y=abs(d.y)<1e-4?1e-4:d.y,u=(lo-E.y)/y,w=(hi-E.y)/y,s=max(max((-B-D)/A,min(u,w)),0.),e=min(min((D-B)/A,max(u,w)),zf);if(e<=s)return 0.;
vec2 k=a+b*s,n=a+b*e;q=(k+n)*.5;vec3 g=1.-vec3(dot(k,k),dot(q,q),dot(n,n))/(r*r);
return (e-s)*dot(max(g,0.),vec3(1,4,1))*.1667*mix(${f(BEAM.foot)},1.,clamp((E.y+d.y*(s+e)*.5-lo)/(hi-lo),0.,1.));}
`;

/**
 * At `lit`: the sun already in l, sp and sv, whole or shadowed, is brought to what the point gets; csu: its share of l.
 * In the caves sv is 0 even in a pool: the pixel mode cuts the light by sv in bands, rings round a soft edge. Nor has
 * the sun a highlight down there, on rock, hair or skin (hl, skp): under SUNLIT the shadow map may be empty.
 */
export const SUN_LIT = `float csk=cvu(P,sv);vec3 csu=y*X*mix(vec3(sd),sw,kb)*csk;l+=csu-y*X*mix(vec3(sd),sw,kb)*sv;float csr=sv>0.&&P.y>${f(SUNLIT.low)}?csk/sv:0.;sp*=csr;hl*=csr;skp*=csr;sv=P.y<${f(OPEN.y)}?0.:min(csk,1.);
`;

/**
 * At `reflect`, the lights summed and in c: all but the sun's brought under a ceiling by its strongest channel, its hue
 * kept (EXPOSURE). A glow by pale limestone, or by white armour, burnt out to white (2026-12-29).
 */
export const EXPOSED = `if(g<=0.){vec3 cl=max(l-csu,0.);float cx=max(cl.r,max(cl.g,cl.b));
if(cx>${f(EXPOSURE.from)}){vec3 ck=csu+cl*(${f(EXPOSURE.from)}+${f(EXPOSURE.over)}*(1.-exp((${f(EXPOSURE.from)}-cx)/${f(EXPOSURE.over)})))/cx;c*=(e(ck)+.001)/(e(l)+.001);l=ck;}}
`;

/** At `fog`, given d the view and z the pixel's distance: the beams, in streaks along the sun (`streak`: with the noise's cube at hand). */
export const beams = (streak: boolean) =>
  SHAFTS.map(
    ({ mouth, r, foot, top, power }) =>
      `{vec2 q;float b=cvb(d,z,${v(mouth)},${f(r)},${f(foot)},${f(top)},q);if(b>0.)c+=vec3(${BEAM.color.map(f).join(',')})*b*${f(power)}/(1.+1.5*dot(c,vec3(.33)))${streak ? '*(.45+1.1*cvg(vec3(q*1.7,T*.05)).x)' : ''};}`,
  ).join('\n');

function v(p: readonly number[]) {
  return `vec3(${p.map(f).join(',')})`;
}
