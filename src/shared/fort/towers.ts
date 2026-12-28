// The three watchtowers (the user, 2026-12-28: "I imagined towers or miradors with big lamps with a halo
// of light to avoid"): their frames, their boxes and their lamps, each against the inside of a wall. In a
// tower's own frame `a` runs along the wall the way its stairs go down and `b` off the wall into the yard.
import type { Brush } from '../world';
import type { Box, Vec3 } from './data';
import { TOWERS } from './data';
import type { Make } from './round';
import { quarter } from './round';

/** Where one stands (TOWERS.at, and the jails' own, cells/data.ts). */
export interface Tower {
  x: number;
  z: number;
  a: readonly [number, number];
  b: readonly [number, number];
  corner: boolean;
}

/** A point of a tower's frame in the world. */
export const towerTo =
  ({ x, z, a: [ax, az], b: [bx, bz] }: Tower) =>
  ([a, y, b]: readonly [a: number, y: number, b: number]): Vec3 => [
    x + a * ax + b * bx,
    y,
    z + a * az + b * bz,
  ];

/** Where a tower's lamp hangs: the pivot its head turns about. */
export const lampAt = (t: Tower): Vec3 => towerTo(t)([0, TOWERS.lamp.y, TOWERS.lamp.out]);

/** The boxes of a tower: its shaft and platform, its stairs, its parapet, its roof out of anyone's reach. */
export const towerBoxes = (t: Tower, shaft: Make, step: Make, roof: Make): Brush[] => {
  const { r, cuts, top, n, tread, w, rail, thick, eaves, crown } = TOWERS;
  const to = towerTo(t);
  const put = (
    make: Make,
    a0: number,
    a1: number,
    y0: number,
    y1: number,
    b0: number,
    b1: number,
  ) => {
    const [p, q] = [to([a0, y0, b0]), to([a1, y1, b1])];
    const box: Box = [
      Math.min(p[0], q[0]),
      Math.max(p[0], q[0]),
      y0,
      y1,
      Math.min(p[2], q[2]),
      Math.max(p[2], q[2]),
    ];
    return make(box);
  };
  const slices = quarter(r, cuts);
  /** The slice the parapet's straight sides run on from. */
  const side = slices.findIndex(([u]) => u > r - thick);
  const inner = slices[side][0];
  /** Its front corners: the one on the far side from the stairs is square against a second wall. */
  const fronts = t.corner ? [1] : [1, -1];
  const s = w - r;
  return [
    put(shaft, -r, r, 0, top, -r, 0),
    ...(t.corner ? [put(shaft, -r, 0, 0, top, 0, r)] : []),
    ...fronts.flatMap(e => slices.map(([u0, u1, v]) => put(shaft, e * u0, e * u1, 0, top, 0, v))),
    ...Array.from({ length: n - 1 }, (_, k) =>
      put(step, r + tread * k, r + tread * (k + 1), 0, top - (top / n) * (k + 1), -r, s),
    ),
    // The parapet: round the front, down the side of the stairs to their head, down the other side.
    ...fronts.flatMap(e =>
      slices.map(([u0, u1, v], i) =>
        put(shaft, e * u0, e * u1, top, top + rail, i < side ? slices[i + 1][2] - 0.1 : 0, v),
      ),
    ),
    put(shaft, inner, r, top, top + rail, s, 0),
    ...(t.corner
      ? [put(shaft, -r, 0, top, top + rail, r - thick, r)]
      : [put(shaft, -r, -inner, top, top + rail, -r, 0)]),
    put(roof, -r, r, eaves, crown, -r, r),
  ];
};
