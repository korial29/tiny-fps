// The solids the open maps' masonry and gear are made of (seraph/open/, moonscape/open/): a quad, a
// box with its edges cut, a tapering block, a flat panel, in flat colours on a map's own layers. Drawn
// only.
import type { Vec3 } from '../mesh';
import { cross, sub, unit } from '../mesh';
import { vertex } from '../shape/emit';

/** A quad a b c d with the normal `n`, in one colour or one a corner. */
export const quad = (
  o: number[],
  p: Vec3[],
  n: Vec3,
  rgb: number[] | number[][],
  layer: number,
) => {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    vertex(o, p[i], n, (typeof rgb[0] === 'number' ? rgb : rgb[i]) as number[], layer);
  }
};

/** A flat rectangle facing up at `y`. */
export const flat = (
  o: number[],
  [x0, z0, x1, z1]: readonly number[],
  y: number,
  rgb: number[],
  layer: number,
) =>
  quad(
    o,
    [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ],
    [0, 1, 0],
    rgb,
    layer,
  );

/** A quad whose normal looks away from `from`. */
const facing = (o: number[], p: Vec3[], from: Vec3, rgb: number[], layer: number) => {
  let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
  const d = sub(p[0], from);
  if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  quad(o, p, n, rgb, layer);
};

/**
 * The block from the rectangle `a` (x0, z0, x1, z1) at `y0` to the rectangle `b` at `y1`: its four
 * flanks and its top; a point where `b` has no width.
 */
export const taper = (
  o: number[],
  a: readonly number[],
  y0: number,
  b: readonly number[],
  y1: number,
  rgb: number[],
  layer: number,
  top = true,
) => {
  const at = (r: readonly number[], y: number): Vec3[] => [
    [r[0], y, r[1]],
    [r[2], y, r[1]],
    [r[2], y, r[3]],
    [r[0], y, r[3]],
  ];
  const [p, q] = [at(a, y0), at(b, y1)];
  const mid: Vec3 = [(a[0] + a[2]) / 2, (y0 + y1) / 2 - Math.abs(y1 - y0), (a[1] + a[3]) / 2];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // From a point on the block's axis at the flank's foot, so that a slope's normal looks out.
    facing(o, [p[i], p[j], q[j], q[i]], [mid[0], Math.min(y0, y1), mid[2]], rgb, layer);
  }
  if (top && b[2] > b[0] && b[3] > b[1]) {
    flat(o, b, y1, rgb, layer);
  }
};

const inset = ([x0, z0, x1, z1]: readonly number[], d: number) => [x0 + d, z0 + d, x1 - d, z1 - d];

/** The box from `lo` to `hi`, its top edges cut by `cut`, the cut a shade paler; no underside. */
export const cut = (
  o: number[],
  lo: readonly number[],
  hi: readonly number[],
  rgb: number[],
  layer: number,
  by = 0.08,
  crown = layer,
) => {
  const a = [lo[0], lo[2], hi[0], hi[2]];
  const c = Math.min(by, (hi[1] - lo[1]) / 2);
  if (!c) {
    taper(o, a, lo[1], a, hi[1], rgb, layer);
    return;
  }
  taper(o, a, lo[1], a, hi[1] - c, rgb, layer, false);
  taper(
    o,
    a,
    hi[1] - c,
    inset(a, c),
    hi[1],
    rgb.map(v => Math.min(1, v * 1.15)),
    crown,
  );
};

/** The points of a pointed arch `w` wide round (0, 0): its foot at `foot`, springing at `spring`, its point at `point`; counted round from the left foot. */
export const lancet = (
  w: number,
  foot: number,
  spring: number,
  point: number,
): [number, number][] => {
  const h = w / 2;
  const rise = point - spring;
  return [
    [-h, foot],
    [-h, spring],
    [-0.62 * h, spring + 0.62 * rise],
    [0, point],
    [0.62 * h, spring + 0.62 * rise],
    [h, spring],
    [h, foot],
  ];
};

/** A flat shape of the points `pts` (along `u`, up) round `c`, facing `n`. */
export const panel = (
  o: number[],
  c: Vec3,
  u: Vec3,
  n: Vec3,
  pts: [number, number][],
  rgb: number[],
  layer: number,
) => {
  const at = ([s, y]: [number, number]): Vec3 => [c[0] + u[0] * s, c[1] + y, c[2] + u[2] * s];
  for (let i = 1; i < pts.length - 1; i++) {
    for (const p of [pts[0], pts[i], pts[i + 1]]) {
      vertex(o, at(p), n, rgb, layer);
    }
  }
};
