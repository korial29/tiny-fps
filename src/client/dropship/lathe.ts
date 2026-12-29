// The dropship's round pieces: a lathed one with hard edges, a straight bar, a hewn one of flat faces.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { lathed } from '../caves/ship/kit';
import { piece } from '../emblem/emit';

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

/** A straight round bar from `a` to `b`: its radius at each, its ends open unless `capped` (`b` the one at `b` alone). */
export const bar = (
  out: number[],
  a: Vec3,
  b: Vec3,
  [r0, r1]: readonly [number, number],
  sides: number,
  rgb: readonly number[],
  capped: boolean | 'b' = false,
) => {
  const d = b.map((v, i) => v - a[i]);
  const long = Math.hypot(...d);
  cut(
    out,
    [
      ...(capped === true ? [[0, 0] as const] : []),
      [r0, 0],
      [r1, long],
      ...(capped ? [[0, long] as const] : []),
    ],
    sides,
    a,
    d.map(v => v / long) as Vec3,
    () => rgb,
  );
};

/**
 * A piece of `sides` flat faces about y through the origin, a corner at the turn `turn`: its profile [radius of its
 * corners, height] from its foot out, up and over, each stretch k in its own colour, facing out of that turn.
 */
export const hewn = (
  out: number[],
  profile: readonly (readonly [number, number])[],
  sides: number,
  turn: number,
  rgb: (k: number) => readonly number[],
  l = -1,
) => {
  const at = ([r, y]: readonly [number, number], i: number): Vec3 => {
    const a = turn + (i * 2 * Math.PI) / sides;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  };
  for (let k = 1; k < profile.length; k++) {
    const [p, q] = [profile[k - 1], profile[k]];
    const flat = Math.cos(Math.PI / sides);
    const [dr, dy] = [(q[0] - p[0]) * flat, q[1] - p[1]];
    for (let i = 0; i < sides; i++) {
      const a = turn + ((i + 0.5) * 2 * Math.PI) / sides;
      const n = unit([dy * Math.cos(a), -dr, dy * Math.sin(a)]);
      const ring = [
        ...(p[0] ? [at(p, i), at(p, i + 1)] : [at(p, i)]),
        ...(q[0] ? [at(q, i + 1), at(q, i)] : [at(q, i)]),
      ];
      piece(out, ring, n, rgb(k - 1) as number[], l);
    }
  }
};
