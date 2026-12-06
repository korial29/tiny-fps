import { tri } from '../flag';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { sgn, sum } from './maths';
import { cross } from '../mesh';

/** A ring of `n` points about (x, y) at `f` ahead, a superellipse of exponent e. */
export const circ = (
  f: number,
  x: number,
  y: number,
  a: number,
  b: number,
  n: number,
  e = 1,
): Vec3[] =>
  Array.from({ length: n }, (_, k) => [
    x + a * sgn(Math.cos((k * 2 * Math.PI) / n), e),
    y + b * sgn(Math.sin((k * 2 * Math.PI) / n), e),
    -f,
  ]);

/**
 * Appends the skin over `rings`, closed polygons one after the next (a ring of one point closes
 * an end), flat shaded: each facet is painted `paint(ring, side)` and faces away from the middle
 * of its two rings.
 */
export const loft = (out: Out, rings: Vec3[][], paint: (i: number, k: number) => number[]) =>
  rings.slice(1).forEach((b, i) => {
    const a = rings[i];
    const all = [...a, ...b];
    const mid = sum(...all.map((p): [Vec3, number] => [p, 1 / all.length]));
    for (let k = 0; k < Math.max(a.length, b.length); k++) {
      const q = [a[k % a.length], a[(k + 1) % a.length], b[(k + 1) % b.length], b[k % b.length]];
      for (const [i0, i1, i2] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [p, r, s] = [q[i0], q[i1], q[i2]];
        const n = cross(sum([r, 1], [p, -1]), sum([s, 1], [p, -1]));
        if (Math.hypot(...n) < 1e-12) {
          continue;
        }
        const away = n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1]) + n[2] * (p[2] - mid[2]) > 0;
        tri(out, p, away ? r : s, away ? s : r, paint(i, k));
      }
    }
  });
