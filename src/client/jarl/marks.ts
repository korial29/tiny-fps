// What is worked into the Jarl's steel, on his mask (mask.ts) and his plates (wrap.ts): lines cut in it, studs, what blades left.
// Laid a hair over the surface they are on, its points and its normals given.
import { cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { quad, vertex } from '../shape/emit';
import { tube } from '../shape/sweep';
import { along } from '../shape/vec';
import { EDGE, METAL, SKULL_BONE, SKULL_DEEP } from './data/paint';

/** A point of a surface and the way out of it. */
export type Spot = [p: Vec3, n: Vec3];
/** A strip of a mark: from and to across it, in its half widths; its colour. */
type Strip = [from: number, to: number, rgb: Vec3];
/** A seam between two plates: dark, its lower lip worn light. */
export const SEAM: Strip[] = [
  [-1, 1, SKULL_DEEP],
  [1, 1.7, SKULL_BONE],
];
/** What a blade left: a cut, its bared steel. */
export const CUT: Strip[] = [
  [-1, 0.2, SKULL_DEEP],
  [0.2, 1, EDGE],
];

/** A mark along `at`, `half` as wide, `up` over the steel; `tips`: how wide still at its ends, to 1. */
export const mark = (
  o: number[],
  at: Spot[],
  half: number,
  strips: Strip[],
  up: number,
  tips = 0.15,
) => {
  const last = at.length - 1;
  for (const [from, to, rgb] of strips) {
    const rim = at.map(([p, n], i) => {
      const way = unit(sub(at[Math.min(last, i + 1)][0], at[Math.max(0, i - 1)][0]));
      const side = unit(cross(n, way));
      const w = half * Math.min(1, tips + (4 * Math.min(i, last - i)) / last);
      const q = along(p, n, up);
      return [along(q, side, from * w), along(q, side, to * w)];
    });
    for (let i = 0; i < last; i++) {
      const q = [rim[i][0], rim[i][1], rim[i + 1][1], rim[i + 1][0]];
      const n = [at[i][1], at[i][1], at[i + 1][1], at[i + 1][1]];
      quad(
        q,
        () => n[0],
        k => vertex(o, q[k], n[k], rgb, rgb === SKULL_DEEP ? -1 : METAL),
      );
    }
  }
};

/** The points of the line `knots`, one every `step` metres at most, `place` putting two of them as far apart as they are. */
export const paced = <P extends number[]>(
  knots: P[],
  step: number,
  place: (p: P) => Vec3 = p => p as unknown as Vec3,
): P[] =>
  knots.flatMap((p, i) => {
    const q = knots[i + 1];
    const n = q ? Math.ceil(Math.hypot(...sub(place(q), place(p))) / step) : 1;
    return q
      ? Array.from({ length: n }, (_, k) => mix(p as never, q as never, k / n) as never)
      : [p];
  });

/** A stud's dome `r` wide, `high` of that. */
export const stud = (
  o: number[],
  [p, n]: Spot,
  r: number,
  lod: number,
  rgb: Vec3 = SKULL_BONE,
  high = 0.6,
) =>
  tube(
    o,
    [-0.002, r * high * 0.75, r * high].map(h => along(p, n, h)),
    i => [r * [1.15, 0.8, 0.02][i]],
    lod > 2 ? 8 : 5,
    (_, i) => mix(SKULL_DEEP, rgb, i ? 1 : 0.15),
    Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0],
    false,
    METAL,
  );
