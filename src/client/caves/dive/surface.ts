// The water's surface as he sees it from under it, in the pool and in the well: the underside of the sheets (sheets.ts),
// in the stream's pixel (rock/water.ts). As real water: over him a round window he sees out by, bright and never still,
// past it a mirror of the dark below with the crystals in it, between the two the ripples' play; the light it lets in
// runs over it in the same nets as on the rock (caustics.ts). It was a grid lit on the CPU each frame (0.86 ms, 2026-12-29).
import { SHEETS, UNDER } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v = (p: readonly number[]) => `vec3(${p.map(f).join(',')})`;
/** Between the pool's box and the well's. */
const PART = (SHEETS.boxes[0][3] + SHEETS.boxes[1][1]) / 2;
const hue = (k: 0 | 1) => `(P.z<${f(PART)}?${v(UNDER.hues[0][k])}:${v(UNDER.hues[1][k])})`;

/** A ripple added to the slope `gd` at the bent place `x`, gone where it is finer than a pixel (`pf`); the short ones slower, as on water. */
const ripple = ([k, way, steep]: readonly number[], i: number) => {
  const [a, b] = [Math.cos(way), Math.sin(way)];
  return `gd+=vec2(${f(a)},${f(b)})*${f(steep)}*cos(dot(vec2(${f(k * a)},${f(k * b)}),x)-T*${f(0.9 * Math.sqrt(k))}+${f(i * 2.1)})*(1.-smoothstep(.3,1.2,${f(k)}*pf));`;
};

/** Given V, toward the eye: `a` how much of the surface there is, thin and ragged at the rock; `w` how much he sees out; `u` the light side of a ripple. */
export const UNDER_GLSL = `if(C.y>1.5&&E.y<P.y){vec2 q=P.xz,gd=vec2(0);float pf=length(fwidth(q));
vec4 s0=cvg(vec3(q.x*.7+T*.06,T*.2,q.y*.7)),s1=cvg(vec3(q.y*1.9,T*.3,q.x*1.9));vec2 x=q+1.9*(s0.xy-.5)+.75*(s1.xy-.5);
${UNDER.ripples.map(ripple).join('\n')}
vec3 n=normalize(vec3(gd.x,-1,gd.y));
float cs=clamp(dot(V,n),0.,1.),w=smoothstep(-.35,.35,1.-1.77*(1.-cs*cs)),a=smoothstep(.05,1.,N.y+.5*(s1.z-.5)*(1.-N.y))*mix(.95,.75,w);
if(Z>1.5){o=vec4(vec3(1.-a),1);return;}
float u=smoothstep(-.3,.34,dot(gd,vec2(.8,.6))),k=cvk(vec3(q.x,T*.12,q.y)*1.1+1.6*vec3(gd.x,0,gd.y),9./(1.+20.*pf));
vec3 h=mix(${hue(0)},${hue(1)},.8*smoothstep(.35,.75,s0.z));
c=mix(${v(UNDER.mirror)}*(.6+.8*s0.w)+h*(.3*k+.3*u)+.5*cvl(P,reflect(-V,n),2.),h*(.36+.95*u+.3*k)+vec3(.5,.75,.8)*(.55*u*u*u+.5*u*k)+.35*cvl(P,-V,2.),w)*a;
#ifdef VISION
if(Vn>0)c=hv(c);
#endif
o=vec4(c,1);return;}
`;
