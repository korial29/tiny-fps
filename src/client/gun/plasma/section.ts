// The plasma pistol's flat-faced sections (body.ts, rear.ts): halves mirrored whole, their
// chamfers' rings, and prisms of them along the AXIS frame (data.ts) or across it.
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { prism } from './prism';

/** A point of the AXIS frame `x` right, `y` up, `f` forward, in the frame (z back). */
export const P = (x: number, y: number, f: number): Vec3 => [x, y, -f];
/** A whole section from its right half (top middle round to foot middle), mirrored to the left. */
export const whole = (half: [number, number][]): [number, number][] => [
  ...half,
  ...half
    .slice(1, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y]),
];
/** The section `s` pulled in by `d` on each axis toward its middle (`c`): a chamfer's ring. */
export const inset = (s: [number, number][], d: number, c = [0, 0]) =>
  s.map(([a, b]): [number, number] => [a - d * Math.sign(a - c[0]), b - d * Math.sign(b - c[1])]);
/** The prism of the section `s` (across, up) through the stations [forward, inset]. */
export const along = (
  out: number[],
  s: [number, number][],
  st: number[][],
  paint: Paint,
  caps?: boolean[],
) =>
  prism(
    out,
    st.map(([f, d]) => inset(s, d).map(([x, y]) => P(x, y, f))),
    i => P(0, 0, st[i][0]),
    paint,
    caps,
  );
/** The prism of the side view `s` (forward, up) through the stations [across, inset]. */
export const across = (out: number[], s: [number, number][], st: number[][], paint: Paint) => {
  const c = [0, 1].map(k => s.reduce((m, p) => m + p[k] / s.length, 0));
  prism(
    out,
    st.map(([x, d]) => inset(s, d, c).map(([f, y]) => P(x, y, f))),
    i => P(st[i][0], c[1], c[0]),
    paint,
  );
};
