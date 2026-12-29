// The nets of light on the rock under the drowned tunnel's water, in the caves' shader (rock/glsl.ts, at `reflect`): the
// other maps' caustics (water/caustics.ts) on the caves' own noise, which has a place in space, so that a net wraps a wall
// or a boulder with no stretch. Light added to what the rock gets, so it shows the rock's own grain and colour.
import { DROWNED, LEVEL } from '../../../shared/caves/drowned.data';
import { TEX } from '../../../shared/types';
import { creases } from '../../water/caustics';
import { NETS, WATER_BEAMS } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${+x.toFixed(5)}`);
const v = (p: readonly number[]) => `vec3(${p.map(f).join(',')})`;

/**
 * cvw(): whether a place is under the tunnel's water. cvn(): the noise the nets are the creases of. cvk(): the net at a
 * place, about 0 to 1, its lines `k` thin.
 */
export const NET_GLSL = `bool cvw(vec3 p){return p.y<${f(LEVEL)}&&(${DROWNED.map(
  ({ min, max }) =>
    `all(lessThan(abs(p.xz-vec2(${f((min[0] + max[0]) / 2)},${f((min[1] + max[1]) / 2)})),vec2(${f((max[0] - min[0]) / 2)},${f((max[1] - min[1]) / 2)})))`,
).join('||')});}
float cvn(vec3 p){return ${f(NETS.gain)}*(cvg(p).x-.5);}
float cvk(vec3 q,float k){vec3 p=q+${f(NETS.warp)}*(cvg(q*.7+T*.12).xyz-.5);return .6*(${creases('cvn', ['CQ', 'transpose(CQ)'], 'p', 'k')});}
`;

/** How much of a beam's middle a place is in, 1 to 0, wider than the beam as the water spreads it. */
const beam = ({ mouth, r }: (typeof WATER_BEAMS)[number]) =>
  `1.-smoothstep(${f(0.4 * r)},${f(NETS.spread * r)},length(cvq(P,${v(mouth)})))`;

/**
 * Strongest under the surface and in the beams, on what faces up; in the hue of the light the rock already has, the
 * crystals' near by; gone before its lines are thinner than a pixel. The rock between its lines loses what they gain.
 */
export const CAUSTICS = `if(abs(L-${TEX.ROCK}.)<.5&&pw<${f(NETS.fade[1])}&&cvw(P)){
float wb=max(${WATER_BEAMS.slice(0, 2).map(beam).join(',')});wb=max(wb,${beam(WATER_BEAMS[2])});
float wa=min(${f(NETS.deep)}+${f(NETS.top)}*exp((P.y-${f(LEVEL)})*${f(1 / NETS.reach)})+${f(NETS.beam)}*wb,${f(NETS.most)})*(.3+.7*smoothstep(-.5,.7,n.y))*(1.-smoothstep(${f(NETS.fade[0])},${f(NETS.fade[1])},pw));
float wn=cvk(P*${f(NETS.scale)},${f(NETS.thin)}/(1.+30.*pw));
vec3 wh=l/max(max(l.r,max(l.g,l.b)),1e-3),wl=l*(1.-.3*min(wa,1.))+wa*wn*mix(${v(NETS.tint)},wh*wh,${f(NETS.hue)});
c*=(e(wl)+.001)/(e(l)+.001);l=wl;}
`;
