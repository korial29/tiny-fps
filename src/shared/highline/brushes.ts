// The generators Highline and the Rooftops course are written with (map.ts, layout.ts): each turns
// a few numbers into brushes, always in the same order. No DOM, no Node API.
import { TEX } from '../types';
import type { Brush, Spawn } from '../world';
import { BASE, BLUE, RED, RISE, ZED } from './constants';

type Vec3 = [number, number, number];

/** A building: the footprint x0..x1 by z0..z1 from the street up to a flat roof at `top`, white concrete over a facade. */
export const roof = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  top: number,
  side: number = TEX.CONCRETE,
): Brush => ({
  min: [x0, BASE, z0],
  max: [x1, top, z1],
  top: TEX.CONCRETE,
  side,
});

/** Any box, corners (x0, y0, z0) and (x1, y1, z1). */
export const box = (
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  top: number,
  side = top,
  tint?: Vec3,
): Brush => ({ min: [x0, y0, z0], max: [x1, y1, z1], top, side, tint });

/** Six steps of 0.4 m, 1 m deep and 2 m wide (x 12 to 14) from z down to z - 6, on a roof at y. */
export const stair = (z: number, y: number): Brush[] =>
  [1, 2, 3, 4, 5, 6].map(k => box([12, y, z - k], [14, y + 0.4 * k, z - k + 1], TEX.CONCRETE));

/** An accent: a slab of tinted paint, corners (x0, y0, z0) and (x1, y1, z1). */
export const pad = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  tint: Vec3,
) => box([x0, y0, z0], [x1, y1, z1], TEX.PAINT, TEX.PAINT, tint);

/**
 * A column of stairs: from `a` to `b` along `axis` (0 for x, 2 for z), across `w0` to `w1` on the
 * other one, rising from `y` to `top` in steps of at most RISE, each step a solid from `low`.
 */
export const stairs = (
  axis: 0 | 2,
  a: number,
  b: number,
  w0: number,
  w1: number,
  y: number,
  top: number,
  low = BASE,
): Brush[] => {
  const n = Math.ceil((top - y) / RISE);
  return Array.from({ length: n }, (_, i) => {
    const [s0, s1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n].sort((p, q) => p - q);
    const up = y + ((top - y) * (i + 1)) / n;
    return axis === 0
      ? box([s0, low, w0], [s1, up, w1], TEX.CONCRETE)
      : box([w0, low, s0], [w1, up, s1], TEX.CONCRETE);
  });
};

/**
 * A ledge ladder: one platform 4 m wide and `d` deep per top in `tops`, the first at (x, z), each
 * next one (dx, dz) further, over the roof at `low`. The hands catch the face of each from the one before.
 */
export const ladder = (
  x: number,
  z: number,
  dx: number,
  dz: number,
  d: number,
  low: number,
  tops: number[],
) =>
  tops.map((top, k) =>
    box(
      [x + k * dx, low, z + k * dz],
      [x + k * dx + 4, top, z + k * dz + d],
      TEX.STEEL,
      TEX.CONCRETE,
    ),
  );

/**
 * The twin of a brush across the line z = `zed` / 2 of a map `zed` long (a generated one's, gen/),
 * a red accent turned blue.
 */
export const flipAcross =
  (zed: number) =>
  (b: Brush): Brush => ({
    ...b,
    min: [b.min[0], b.min[1], zed - b.max[2]],
    max: [b.max[0], b.max[1], zed - b.min[2]],
    tint: b.tint === RED ? BLUE : b.tint,
  });

/** The twin of a point across the line z = `zed` / 2. */
export const twinAcross =
  (zed: number) =>
  ([x, y, z]: Vec3): Vec3 => [x, y, zed - z];

/** The twin of a brush across the centre line. */
export const flip = (b: Brush): Brush => flipAcross(ZED)(b);

/** The twin of a point across the centre line. */
export const twin = (p: Vec3): Vec3 => twinAcross(ZED)(p);

/** Where a team starts: two rows at height `y` facing the other end, the front row at the x of `front`, z, the back one at those of `back`, z2. */
export const row = (
  front: number[],
  back: number[],
  y: number,
  yaw: number,
  z: number,
  z2: number,
): Spawn[] => [
  ...front.map((x): Spawn => [x, y, z, yaw]),
  ...back.map((x): Spawn => [x, y, z2, yaw]),
];
