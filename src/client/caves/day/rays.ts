// The shafts of light down the holes and into the last way: beams of a sheet or two each, added over the scene
// (render/blend.ts smoke(): no alpha adds) by their own few lines in the map's program (RAY_GLSL, in rock/glsl.ts OWN).
import { hash } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import { cross, unit } from '../../mesh';
import { across, add, times } from '../dress/shapes';
import { RAY, SHAFTS } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${x}`);

/** C.x goes from -1 to 1 across a beam, C.y from 0 at its top to 1 at its foot, C.w its strength; dust drifts in it. */
export const RAY_GLSL = `if(L<${f(RAY.layer + 0.5)}){if(Z>1.5){o=vec4(0);return;}float x=1.-C.x*C.x,s=abs(dot(normalize(N),normalize(E-P)));
float k=C.w*x*x*smoothstep(0.,.12,C.y)*(1.-smoothstep(.55,1.,C.y))*smoothstep(.1,.55,s)*smoothstep(${f(RAY.near[0])},${f(RAY.near[1])},distance(E,P));
k*=.6+.8*cvg(vec3(P.x*.9,P.y*.25-T*.06,P.z*.9)).x;o=vec4(vec3(${RAY.color.map(f).join(',')})*k*k*.5,0);return;}
`;

export const raysOf = (): number[] => {
  const out: number[] = [];
  SHAFTS.forEach(({ top, r, foot, way, beams, power }, i) => {
    const d = unit(way);
    const [a, b] = across(d);
    const long = (top[1] - foot) / -d[1];
    for (let k = 0; k < beams; k++) {
      const rnd = (n: number) => hash(i * 40 + k, n, 77);
      const [e, off] = [6.28 * rnd(1), k ? r * Math.sqrt(rnd(2)) : 0];
      const c = add(add(top, a, Math.cos(e) * off), b, Math.sin(e) * off);
      const half = r * (0.22 + 0.4 * rnd(3));
      const turn = 3.14 * rnd(4);
      for (const q of [0, 1]) {
        const g = turn + (q * Math.PI) / 2;
        const side = add(times(a, Math.cos(g)), b, Math.sin(g));
        const n = unit(cross(side, d));
        // Wider to its foot, as the day comes in from more than the sun.
        const p = (u: number, t: number): number[] => [
          ...(add(add(c, d, long * t), side, u * half * (1 + 0.7 * t)) as Vec3),
          ...n,
          ...[u, t, RAY.layer, power * (0.6 + 0.6 * rnd(5))],
        ];
        for (const [u, t] of [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 0],
          [1, 1],
          [-1, 1],
        ]) {
          out.push(...p(u, t));
        }
      }
    }
  });
  return out;
};
