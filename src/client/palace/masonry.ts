// Old masonry for the palace's great stair (stair.ts): a solid laid in staggered courses of squared
// stones with bevelled edges, so its joints are carved, not printed, and no stone shows the same
// patch of the texture as its neighbour. After landfall/ruins.ts block(), on any texture, with the
// faces inside the solid left out.
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { unit } from '../mesh';
import { quad } from '../shape/emit';
import { MASONRY } from './data';

/** The faces of a box, a bit each: low and high x, y and z. */
export const SIDE = { X0: 1, X1: 2, Y0: 4, Y1: 8, Z0: 16, Z1: 32 } as const;

/** A box's two corners. */
type Box = [lo: Vec3, hi: Vec3];

/**
 * One stone from `lo` to `hi`, only its faces in `seen` (SIDE bits) and the bevels and corners that
 * touch one, `light` its tint (shape/textured.ts lightOf()), its texture shifted by `shift` metres.
 */
export const stone = (
  out: number[],
  [lo, hi]: Box,
  seen: number,
  light: number,
  [su, sv]: [number, number],
) => {
  const d = Math.min(MASONRY.bevel, ...hi.map((h, i) => (h - lo[i]) / 3));
  /** Whether the side of corner bits `b` (1 x, 2 y, 4 z) on the axis `k` is seen. */
  const shows = (b: number, k: number) => (seen >> (2 * k + ((b >> k) & 1))) & 1;
  /** The point of corner `b` on its face across the axis `k`. */
  const p = (b: number, k: number): Vec3 =>
    [0, 1, 2].map(i => {
      const high = (b >> i) & 1;
      const at = high ? hi[i] : lo[i];
      return i === k ? at : at + (high ? -d : d);
    }) as Vec3;
  /** Lays `q` facing out of the sides `b` on the axes `on`, if one of them is seen. */
  const put = (q: Vec3[], b: number, on: number[]) => {
    const main = on.find(k => shows(b, k));
    if (main === undefined) {
      return;
    }
    const n = unit([0, 1, 2].map(i => (on.includes(i) ? ((b >> i) & 1 ? 1 : -1) : 0)) as Vec3);
    const [u, v] = main === 0 ? [2, 1] : main === 1 ? [0, 2] : [0, 1];
    quad(
      q,
      () => n,
      i =>
        out.push(
          ...q[i],
          ...n,
          MASONRY.k * (q[i][u] + su),
          MASONRY.k * (q[i][v] + sv),
          TEX.STONE,
          light,
        ),
    );
  };
  for (let k = 0; k < 3; k++) {
    const [i, j] = [(k + 1) % 3, (k + 2) % 3];
    const [a, b] = [1 << i, 1 << j];
    for (const s of [0, 1 << k]) {
      put(
        [s, s | a, s | a | b, s | b].map(e => p(e, k)),
        s,
        [k],
      );
    }
    // The four bevels along the axis k.
    for (const e of [0, a, b, a | b]) {
      put([p(e, i), p(e, j), p(e | (1 << k), j), p(e | (1 << k), i)], e, [i, j]);
    }
  }
  for (let e = 0; e < 8; e++) {
    const t = [p(e, 0), p(e, 1), p(e, 2)];
    put([t[0], t[1], t[2], t[2]], e, [0, 1, 2]);
  }
};

/** Where the joints of course `k` fall from `a` to `b`, ends included; odd courses half a stone on. */
const joints = (a: number, b: number, k: number, seed: number, long: number): number[] => {
  const n = Math.max(1, Math.round((b - a) / long));
  const l = (b - a) / n;
  const inner = Array.from({ length: n - 1 + (k % 2) }, (_, i) => {
    const at = i + (k % 2 ? 0.5 : 1);
    return a + l * (at + MASONRY.jitter * (2 * hash(i, k, seed) - 1));
  });
  return [a, ...inner, b];
};

/**
 * The solid `[lo, hi]` laid in stones, its faces in `seen` alone, each stone one of the tints
 * `lights` (the first the commonest). `seed` makes its joints its own; `whole` lays one stone a
 * course across z (a step).
 */
export const lay = (
  out: number[],
  [lo, hi]: Box,
  seen: number,
  lights: number[],
  seed: number,
  whole = false,
) => {
  const rows = Math.ceil((hi[1] - lo[1]) / MASONRY.course - 0.01);
  const long = whole ? MASONRY.step : MASONRY.long;
  for (let r = 0; r < rows; r++) {
    const xs = joints(lo[0], hi[0], r + seed, seed, long);
    const zs = whole ? [lo[2], hi[2]] : joints(lo[2], hi[2], r + seed + 1, seed + 50, long);
    for (let i = 0; i + 1 < xs.length; i++) {
      for (let j = 0; j + 1 < zs.length; j++) {
        const on =
          (i ? 0 : SIDE.X0) |
          (i + 2 < xs.length ? 0 : SIDE.X1) |
          (r ? 0 : SIDE.Y0) |
          (r + 1 < rows ? 0 : SIDE.Y1) |
          (j ? 0 : SIDE.Z0) |
          (j + 2 < zs.length ? 0 : SIDE.Z1);
        if (!(on & seen)) {
          continue;
        }
        const id = seed * 97 + r * 31 + i * 7 + j;
        const tone = hash(id, 1, 3);
        stone(
          out,
          [
            [xs[i], lo[1] + r * MASONRY.course, zs[j]],
            [xs[i + 1], Math.min(hi[1], lo[1] + (r + 1) * MASONRY.course), zs[j + 1]],
          ],
          on & seen,
          lights[tone < 0.55 ? 0 : tone < 0.8 ? 1 : 2],
          [7 * hash(id, 2, 3), 7 * hash(id, 3, 3)],
        );
      }
    }
  }
};
