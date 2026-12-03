import { mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { across, ring } from '../parts';

/** The height of the hull's deck at `a` ahead. */
export const deck = (a: number) => across(a)[1];

/** On the hull's side `s` at `a` ahead: `v` down it (0 the shoulder, 1 the chine), `out` proud of it. */
export const flank = (s: number, a: number, v: number, out = 0.008): Vec3 => {
  const q = ring(a);
  const p = mix(q[s > 0 ? 2 : 7], q[s > 0 ? 3 : 6], v);
  return [p[0] + s * out, p[1], p[2]];
};
