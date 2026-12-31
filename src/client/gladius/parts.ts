// What the gladius, the bracelet and the shield are turned from: runs of rings, smooth along themselves and round, sharp from one
// run to the next.
import { layer } from '../shape/emit';
import { section, skin } from '../shape/sweep';

/** A ring: how far along, half its size across and the other way. */
export type Row = readonly [along: number, a: number, b: number];

/** Rings along -z round the z axis, `n` points each, squared by `e`, through `rows` in order, in `rgb` on `l`. */
export const turned = (
  out: number[],
  rows: readonly Row[],
  n: number,
  rgb: readonly number[],
  l: number,
  e = 1,
) => {
  const from = out.length;
  const rings = rows.map(([f, a, b]) => section([0, 0, -f], [1, 0, 0], [0, 1, 0], a, b, n, e));
  skin(out, rings, () => [rgb[0], rgb[1], l, rgb[2]]);
  layer(out, from, l);
};

/** The same, each step between two rings on its own: hard edges, as a bevel has. */
export const bevelled = (
  out: number[],
  rows: readonly Row[],
  n: number,
  paint: (step: number) => readonly number[],
  l: number,
  e = 1,
) => {
  for (let i = 1; i < rows.length; i++) {
    turned(out, [rows[i - 1], rows[i]], n, paint(i - 1), l, e);
  }
};
