// The dropship's round pieces: a lathed one with hard edges, a straight bar.
import type { Vec3 } from '../mesh';
import { lathed } from '../caves/ship/kit';

/** A lathed piece about the unit `axis` through `c` with a hard edge at each point of its profile: each stretch k of it on its own, in its own colour. */
export const cut = (
  out: number[],
  profile: readonly (readonly [number, number])[],
  sides: number,
  c: Vec3,
  axis: Vec3,
  rgb: (k: number) => readonly number[],
) => {
  for (let k = 1; k < profile.length; k++) {
    lathed(out, [profile[k - 1], profile[k]], sides, c, axis, { rgb: rgb(k - 1) });
  }
};

/** A straight round bar from `a` to `b`: its radius at each, its ends open unless `capped`. */
export const bar = (
  out: number[],
  a: Vec3,
  b: Vec3,
  [r0, r1]: readonly [number, number],
  sides: number,
  rgb: readonly number[],
  capped = false,
) => {
  const d = b.map((v, i) => v - a[i]);
  const long = Math.hypot(...d);
  const end = (at: readonly [number, number]) => (capped ? [at] : []);
  cut(
    out,
    [...end([0, 0]), [r0, 0], [r1, long], ...end([0, long])],
    sides,
    a,
    d.map(v => v / long) as Vec3,
    () => rgb,
  );
};
