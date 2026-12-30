import { TAU } from '../../shared/physics';
import { add, cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { FINGER_SIDES } from './fingers';
import type { Ring } from './fingers';
import {
  PANELS,
  PANEL_EDGE,
  PANEL_OUT,
  PANEL_ROUND,
  PANEL_ROWS,
  PANEL_TONE,
  SEAM,
  SEAM_OUT,
  SEAM_SPAN,
  SEAM_TONE,
  SEAM_WIDE,
} from './data/fitted';

type Put = (p: Vec3, n: Vec3) => void;

/** The points of the drawn tube of `rings`, `square` across at each (tube()): at ring `r` and side `k`, fractions of each, on its flat faces. */
const onTube = (rings: Ring[], square: (r: number) => number) => {
  const corners: Vec3[] = [];
  const corner = (ring: number, side: number): Vec3 => {
    const k = (side + FINGER_SIDES) % FINGER_SIDES;
    return (corners[ring * FINGER_SIDES + k] ??= (() => {
      const [c, x, y] = rings[ring];
      const a = (k * TAU) / FINGER_SIDES;
      const e = Math.sin(a) < 0 ? 1 : square(ring);
      const [u, v] = [Math.cos(a), Math.sin(a)].map(q => Math.sign(q) * Math.abs(q) ** e);
      return [0, 1, 2].map(d => c[d] + x[d] * u + y[d] * v) as Vec3;
    })());
  };
  return (r: number, k: number): Vec3 => {
    const [r0, k0] = [Math.min(Math.floor(r), rings.length - 2), Math.floor(k)];
    const side = (ring: number) => mix(corner(ring, k0), corner(ring, k0 + 1), k - k0);
    return mix(side(r0), side(r0 + 1), r - r0);
  };
};

/** A grid of points as a skin, its normals smooth and out of the finger `out`. */
const patch = (grid: Vec3[][], out: (r: number, k: number) => Vec3, put: Put) => {
  const at = (r: number, k: number) =>
    grid[Math.min(Math.max(r, 0), grid.length - 1)][Math.min(Math.max(k, 0), grid[0].length - 1)];
  const n = grid.map((row, r) =>
    row.map((_, k): Vec3 => {
      const m = unit(cross(sub(at(r, k + 1), at(r, k - 1)), sub(at(r + 1, k), at(r - 1, k))));
      const o = out(r, k);
      return m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0 ? (m.map(v => -v) as Vec3) : m;
    }),
  );
  for (let r = 1; r < grid.length; r++) {
    for (let k = 1; k < grid[0].length; k++) {
      for (const [i, j] of [
        [r - 1, k - 1],
        [r - 1, k],
        [r, k],
        [r - 1, k - 1],
        [r, k],
        [r, k - 1],
      ]) {
        put(grid[i][j], n[i][j]);
      }
    }
  }
};

/**
 * What a fitted glove has on a finger, through `put`: padded panels on the back of its bones and a
 * seam down one side, on the tube of `rings`, `square` across at each (tube()). Up to ring `to`: the
 * glove's edge, or its tip. `ink` sets the colour `put` writes, from the glove's `tint`.
 */
export const fitted = (
  put: Put,
  rings: Ring[],
  square: (r: number) => number,
  from: number,
  to: number,
  tint: number[],
  ink: (c: number[]) => void,
  /** How many sides round the finger its panels are turned, and no seam (the thumb's, THUMB_TURN). */
  turn = 0,
) => {
  const round = PANEL_ROUND.map(k => k + turn);
  const tube = onTube(rings, square);
  /** The tube's point at (r, k) `high` metres out of it, and the way out there. */
  const point = (r: number, k: number, high: number): Vec3 =>
    add(tube(r, k), out(r, k).map(v => v * high) as Vec3);
  const out = (r: number, k: number): Vec3 => {
    const q = Math.min(Math.floor(r), rings.length - 2);
    return unit(sub(tube(r, k), mix(rings[q][0], rings[q + 1][0], r - q)));
  };
  const lit = ([k, more]: number[]) => tint.map(v => v * k + more);
  ink(lit(PANEL_TONE));
  for (const [a, b] of PANELS) {
    if (a < from || b > to) {
      continue;
    }
    // Its rim sunk under the skin, then its bevel, then its top.
    const rows = PANEL_ROWS.map(f => a + (b - a) * f);
    const high = (r: number, k: number) => {
      const rim = Math.min(r, rows.length - 1 - r, k, round.length - 1 - k);
      return rim ? PANEL_OUT : -PANEL_OUT * PANEL_EDGE;
    };
    patch(
      rows.map((r, i) => round.map((k, j) => point(r, k, high(i, j)))),
      (i, j) => out(rows[i], round[j]),
      put,
    );
  }
  // The thumb's panels lie where its seam would run.
  if (turn) {
    return;
  }
  ink(lit(SEAM_TONE));
  const [s0, s1] = [Math.max(SEAM_SPAN[0], from), Math.min(SEAM_SPAN[1], to)];
  const rows = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i);
  const k = SEAM;
  patch(
    rows.map(r => {
      const [c, y] = [point(r, k, 0), rings[r][2]];
      const w = unit(y).map(v => v * SEAM_WIDE) as Vec3;
      return [sub(c, w), add(c, out(r, k).map(v => v * SEAM_OUT) as Vec3), add(c, w)];
    }),
    i => out(rows[i], k),
    put,
  );
};
