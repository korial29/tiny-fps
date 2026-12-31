// The storm's swell: one height over the plan and the clock, in GLSL for the sheet's vertices, its pixels and the
// splashes on it, and in TypeScript for the tests. Drawn alone: the map's water stays level.
import { LIFT, SEA } from '../landfall/data';
import { glf } from '../landfall/water';
import { SWELL, WAVES } from './data';

const G = 9.81;
/** A wave's number, its direction and its speed (rad/s), a deep sea's. */
const numbers = WAVES.map(([long, a, w]) => {
  const k = (2 * Math.PI) / long;
  return { kx: k * Math.cos(a), kz: k * Math.sin(a), w, om: Math.sqrt(G * k) };
});
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
/** The landing's middle on the water's edge side, from which the sheet's reach counts. */
const MIDDLE = [-60, 60] as const;

/** The swell's height over its level at (x, z), over `deep` metres of water at the time `t` (s), as sw(). */
export const swell = (x: number, z: number, deep: number, t: number) => {
  let h = 0;
  for (const { kx, kz, w, om } of numbers) {
    const s = 0.5 + 0.5 * Math.sin(x * kx + z * kz - t * om);
    h += w * s * s;
  }
  const { lanes, open, shoal, out, aside, far } = SWELL;
  const o = Math.max(
    smooth(out[0], out[1], -x),
    smooth(aside[0], aside[1], Math.abs(z - MIDDLE[1])),
  );
  const [lo, hi] = lanes.map((v, i) => v + (open[i] - v) * o);
  const flat = 1 - smooth(far[0], far[1], Math.hypot(x - MIDDLE[0], z - MIDDLE[1]));
  return smooth(shoal[0], shoal[1], deep) * flat * ((lo + hi) * h - lo);
};

const pair = (v: readonly number[]) => v.map(glf).join(',');
/**
 * sw(): the swell at `q` of the plan over `dp` metres of water: its height; `H` how high on its waves, 0 to 1; `g` its
 * slope, which goes on where the sheet itself is flat, too far for its own vertices.
 */
export const SWELL_GLSL = `float sw(vec2 q,float dp,out float H,out vec2 g){H=0.;g=vec2(0);float a,s;
${numbers.map(({ kx, kz, w, om }) => `a=dot(q,vec2(${pair([kx, kz])}))-T*${glf(om)};s=.5+.5*sin(a);H+=${glf(w)}*s*s;g+=${glf(w)}*s*cos(a)*vec2(${pair([kx, kz])});`).join('\n')}
float o=max(smoothstep(${pair(SWELL.out)},-q.x),smoothstep(${pair(SWELL.aside)},abs(q.y-${glf(MIDDLE[1])}))),d=smoothstep(${pair(SWELL.shoal)},dp);
vec2 l=mix(vec2(${pair(SWELL.lanes)}),vec2(${pair(SWELL.open)}),o);g*=d*(l.x+l.y);
return d*(1.-smoothstep(${pair(SWELL.far)},length(q-vec2(${pair(MIDDLE)}))))*((l.x+l.y)*H-l.x);}
`;

const [near, clear, level, over] = SWELL.calm;
/**
 * VERT's //CROWD (Decor.swell): the sea's sheet raised by the swell. Flat round an eye at the water's own level (a
 * swimmer's), which it would go over; from a deck or the sand nothing is.
 */
export const SWELL_VERT = `#define CROWD
#ifndef INSTANCES
uniform float T;uniform vec3 E;
#endif
${SWELL_GLSL}void crowd(){if(abs(c.z+${glf(-SEA)})>.1)return;float h;vec2 g;
P.y+=sw(p.xz,c.x,h,g)*max(smoothstep(${pair([near, clear])},length(P-E)),smoothstep(${pair([level, over])},abs(E.y-${glf(LIFT)})));}
`;
