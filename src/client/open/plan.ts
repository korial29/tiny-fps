// An open tactics map's plan (WorldDef.open, the user, 2026-12-22) read for its drawing, whatever its
// setting: a box off a run of edge, a ramp's slope and the stretches of its parapets. Pure.
import type { OpenDef, Ramp, Wall } from '../../shared/gen/open/types';
import type { Vec3 } from '../mesh';

/** A box standing d0 to d1 out from the wall's face (inward below 0), s0 to s1 along it, y0 to y1 high. */
export const off = (
  w: Wall,
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  d0: number,
  d1: number,
) => {
  const k = w.up ? 1 : -1;
  const [a, b] = [w.at + k * d0, w.at + k * d1];
  const at = (n: number, s: number, y: number): Vec3 => (w.axis === 0 ? [n, y, s] : [s, y, n]);
  return [at(Math.min(a, b), s0, y0), at(Math.max(a, b), s1, y1)] as const;
};

/** A climb along axis `a` (0 x, 2 z): the floor's height y0 at s0, y1 at s1. */
export interface Climb {
  a: 0 | 2;
  s0: number;
  s1: number;
  y0: number;
  y1: number;
}
/** The climb's height at `s`. */
export const heightAt = ({ s0, s1, y0, y1 }: Climb, s: number) =>
  y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);

/** The slope of a ramp. */
export const climbOf = ({ ground, raise }: OpenDef, { q, way }: Ramp): Climb => {
  const x = way[0] === 'x';
  const [s0, s1] = x ? [q[0], q[2]] : [q[1], q[3]];
  const [lo, hi] = way[1] === '+' ? [ground, ground + raise] : [ground + raise, ground];
  return { a: x ? 0 : 2, s0, s1, y0: lo, y1: hi };
};

/** The stretch of each side of the ramp its parapet cells take: [side's place, up, from, to]. */
export const sides = (
  open: OpenDef,
  c: Climb,
  { q }: Ramp,
): [number, 0 | 1, number, number, boolean][] => {
  const [t0, t1] = c.a === 0 ? [q[1], q[3]] : [q[0], q[2]];
  return (
    [
      [t0, 0],
      [t1, 1],
    ] as const
  ).flatMap(([at, up]) => {
    const runs = open.walls.filter(
      (w: Wall) =>
        w.slope &&
        w.axis === 2 - c.a &&
        w.up === up &&
        w.at === at &&
        w.from >= c.s0 &&
        w.to <= c.s1,
    );
    return runs.length
      ? [
          [
            at,
            up,
            Math.min(...runs.map(w => w.from)),
            Math.max(...runs.map(w => w.to)),
            runs[0].deep,
          ] as [number, 0 | 1, number, number, boolean],
        ]
      : [];
  });
};
