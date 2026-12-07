import { LIMB } from '../../../shared/types';
import { JOINT as J } from '../../rig';
import { KIND } from '../../face/features';
import { FLESH } from '../head';
import { put } from './context';
import type { Head } from './types';

/** A head triangle, coloured `col`, or per corner from the head's tints when `col` is negative. */
export const tri = (hd: Head, a: number, b: number, d: number, col: number) => {
  const { t, c, c2, cm, l } = hd.s;
  const { tints } = hd;
  if (new Set([a, b, d]).size < 3) {
    return;
  }
  // Wound as the trunk's; each corner coloured where it is, so the hairline, the brows and the
  // lips blend over a triangle instead of stepping.
  for (const k of [a, d, b]) {
    t.push(k);
    const [p, q, mix] = col < 0 ? (tints[k] ?? [FLESH, FLESH, 0]) : [col, col, 0];
    c.push(p);
    c2[c.length - 1] = q;
    cm[c.length - 1] = mix;
  }
  l.push(LIMB.HEAD);
};

/**
 * A piece of the face of its own, of kind `k`: a grid of points (the right eye's, mirrored for
 * the left; `wrap` joins its last column to its first), coloured per point, wound to face the
 * front. Points at one place are one vertex, in all the pieces.
 */
export const patch = (
  hd: Head,
  k: number,
  cols: number,
  n: number,
  wrap: boolean,
  at: (i: number, j: number, m: number) => number[],
  col: (i: number, j: number) => number[],
  uv?: (i: number, j: number) => number[],
) => {
  const { s, tints, spots } = hd;
  const { v, uvs } = s;
  s.kind = k;
  for (const m of [1, -1]) {
    const grid = Array.from({ length: n }, (_, r) => {
      const row: number[] = [];
      for (let i = 0; i < cols; i++) {
        const p = at(i, r, m);
        const q = [m * p[0], p[1], p[2]];
        const key = q.map(e => e.toFixed(6)).join();
        const h = spots.get(key) ?? put(s, q, J.HEAD, J.HEAD, 0);
        spots.set(key, h);
        uvs[h] = uv?.(i, r);
        tints[h] = col(i, r);
        row.push(h);
      }
      return row;
    });
    let flip: boolean | undefined;
    for (let r = 0; r + 1 < n; r++) {
      for (let i = 0; i < (wrap ? cols : cols - 1); i++) {
        const j = (i + 1) % cols;
        for (const q of [
          [grid[r][i], grid[r][j], grid[r + 1][j]],
          [grid[r][i], grid[r + 1][j], grid[r + 1][i]],
        ]) {
          if (new Set(q).size < 3) {
            continue;
          }
          const [a, b, d] = q.map(h => h * 6);
          flip ??=
            (v[b] - v[a]) * (v[d + 1] - v[a + 1]) - (v[b + 1] - v[a + 1]) * (v[d] - v[a]) > 0;
          tri(hd, q[0], flip ? q[1] : q[2], flip ? q[2] : q[1], -1);
        }
      }
    }
  }
  s.kind = KIND.BODY;
};
