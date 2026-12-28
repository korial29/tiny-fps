// Round shapes in boxes (the user, 2026-12-28: "round it, no raw angles"): a quarter of a disc as a few
// boxes side by side, whose corners stand within 0.15 m of the arc the client draws (client/fort/). The
// watchtowers, the walls' drums and the buildings' corners are cut so.
import type { Brush } from '../world';
import type { Box } from './data';

/** A box's surface and place: what stands there is drawn by the client. */
export type Make = (b: Box) => Brush;

/** A slice of the quarter disc of radius `r`: over [u0, u1] on one axis, 0 to `v` on the other. */
export type Slice = readonly [u0: number, u1: number, v: number];

/** The quarter disc of radius `r` in `n` slices, from the full one on the axis to the shortest at its rim. */
export const quarter = (r: number, n: number): Slice[] => {
  const d = Math.PI / 2 / n;
  return Array.from({ length: n }, (_, i): Slice => [
    r * Math.sin(i * d),
    i === n - 1 ? r : r * Math.sin((i + 1) * d),
    i ? r * Math.cos((i + 0.5) * d) : r,
  ]);
};

/** A footprint on the floor plane. */
export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/** The four corners of a footprint: north is z0, west x0. */
export type Corner = 'nw' | 'ne' | 'sw' | 'se';

/** A solid footprint from `y0` to `y1`, its corners in `round` cut to the radius `r`. */
export const plate = (
  { x0, x1, z0, z1 }: Rect,
  round: readonly Corner[],
  r: number,
  n: number,
  [y0, y1]: readonly [number, number],
  make: Make,
): Brush[] => {
  const cut = (c: Corner, v: number) => (round.includes(c) ? r - v : 0);
  const side = (w: boolean) => {
    const [a, b]: Corner[] = w ? ['nw', 'sw'] : ['ne', 'se'];
    return round.includes(a) || round.includes(b)
      ? quarter(r, n).map(([u0, u1, v]) =>
          make([
            w ? x0 + r - u1 : x1 - r + u0,
            w ? x0 + r - u0 : x1 - r + u1,
            y0,
            y1,
            z0 + cut(a, v),
            z1 - cut(b, v),
          ]),
        )
      : [make([w ? x0 : x1 - r, w ? x0 + r : x1, y0, y1, z0, z1])];
  };
  return [
    ...side(true),
    ...(x1 - x0 > 2 * r + 1e-6 ? [make([x0 + r, x1 - r, y0, y1, z0, z1])] : []),
    ...side(false),
  ];
};

const ALL: Corner[] = ['nw', 'ne', 'sw', 'se'];
/** A whole disc of radius `r` round (x, z). */
export const disc = (
  x: number,
  z: number,
  r: number,
  n: number,
  ys: readonly [number, number],
  make: Make,
): Brush[] => plate({ x0: x - r, x1: x + r, z0: z - r, z1: z + r }, ALL, r, n, ys, make);

/** A barrel vault over a footprint, its axis along its long side, rising by `rise` from `y`: `n` boxes, one on the other. */
export const vault = (
  { x0, x1, z0, z1 }: Rect,
  y: number,
  rise: number,
  n: number,
  make: Make,
): Brush[] => {
  const along = x1 - x0 >= z1 - z0;
  const half = (along ? z1 - z0 : x1 - x0) / 2;
  return Array.from({ length: n }, (_, i) => {
    // Its half width at the middle of the layer, on the ellipse the client draws.
    const inset = half * (1 - Math.sqrt(1 - ((i + 0.5) / n) ** 2));
    const [lo, hi] = [y + (rise * i) / n, y + (rise * (i + 1)) / n];
    return make(
      along ? [x0, x1, lo, hi, z0 + inset, z1 - inset] : [x0 + inset, x1 - inset, lo, hi, z0, z1],
    );
  });
};
