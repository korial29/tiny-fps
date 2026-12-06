// The generators of the moon's base (moonbase.ts lays it out with them): the dome's shell and wall
// slices, ghosts about its centre, stairs, walls with doorways and the modules. They read the
// numbers of dome.ts. No DOM, no Node API.
import { TEX } from '../types';
import type { Brush } from '../world';
import { box } from './boxes';
import type { Bx } from './boxes';
import { DOME, HALL, HEAD, MOUTHS, R, RISE, ROOM, SNUG, TUBES, WALL } from './dome';

const { CONCRETE, HULL } = TEX;
const [T, H] = [WALL, HEAD];
const [[, , TZ0], [, TY], [UX0, , UZ0]] = TUBES.flatMap(t => [t.min, t.max]);
const [[, D0], [, D1]] = HALL;

/** The dome's radius at height y: the drum up to y 5, then the shell to the apex at y 17. */
export const shell = (y: number) => (y < 5 ? R : R * Math.sqrt(1 - ((y - 5) / 12) ** 2));
/** v to the decimetre. */
export const q = (v: number) => Math.round(v * 10) / 10;
/** The half sides (x, z) of the boxes that cover the circle of radius r, centred (AROUND). */
export const around = (shares: number[][], r: number) =>
  shares.map(([a, b]) => [q(a * r), q(b * r)]);

/** The rectangles (x0, z0, x1, z1), their mirrors and their quarter turns about the centre, each once. */
export const turns = (l: number[][]) => [
  ...new Map(
    l
      .flatMap(([x0, z0, x1, z1]) =>
        [1, -1].flatMap(i =>
          [1, -1].flatMap(j =>
            [
              [x0, x1, z0, z1],
              [z0, z1, x0, x1],
            ].map(([a, b, c, d]) => [
              Math.min(i * a, i * b),
              Math.min(j * c, j * d),
              Math.max(i * a, i * b),
              Math.max(j * c, j * d),
            ]),
          ),
        ),
      )
      .map((p): [string, number[]] => [`${p}`, p]),
  ).values(),
];

/**
 * The dome's wall in its first octant (x >= z >= 0, about the centre), as rectangles (x0, z0, x1,
 * z1): slices along z, each from the hall to the drum at its near end. A slice's far corner is
 * then SNUG outside the drum, so z squared grows by 2 R SNUG + SNUG squared a slice. They also
 * break at the hall's steps, the side of the door and the sides of the tubes' mouth, so a mouth
 * is a slice of its own.
 */
export const SLICES = (() => {
  const top = R / Math.SQRT2;
  const step = 2 * R * SNUG + SNUG * SNUG;
  const cuts = [
    ...Array.from(
      { length: Math.ceil(top ** 2 / step) },
      (_, k) => Math.round(Math.sqrt(k * step) * 100) / 100,
    ),
    D0,
    D1,
    MOUTHS[0][2],
    q(-MOUTHS[1][1] - MOUTHS[1][2]),
    q(-MOUTHS[1][1] + MOUTHS[1][2]),
  ];
  const zs = [...new Set([...cuts.filter(z => z < top), top])].sort((a, b) => a - b);
  const rects = [...HALL, ...HALL.map(([a, b]) => [b, a])];
  const cm = (v: number) => Math.ceil(v * 100) / 100;
  return zs.slice(1).flatMap((z1, i) => {
    const z0 = zs[i];
    const inner = Math.max(...rects.filter(([, b]) => b > z0).map(([a]) => a));
    const outer = cm(Math.sqrt(R * R - z0 * z0));
    // Past the hall's corner the slices reach the diagonal: a square on it, the quarter turn of
    // its own, joins each to its turn without the two overlapping.
    return inner < z1
      ? [
          [z0, z0, z1, z1],
          [z1, z0, outer, z1],
        ]
      : [[inner, z0, outer, z1]];
  });
})();
/**
 * Where a slice of the dome's wall starts: over a mouth if it is that mouth's slice (across the
 * mouth's width and at the hall's wall), on the floor otherwise.
 */
const mouth = ([x0, z0, x1, z1]: number[]) =>
  MOUTHS.find(([x, z, w]) =>
    Math.abs(x) > Math.abs(z)
      ? x0 <= x && x <= x1 && z - w - 1e-6 <= z0 && z1 <= z + w + 1e-6
      : z0 <= z && z <= z1 && x - w - 1e-6 <= x0 && x1 <= x + w + 1e-6,
  )?.[3] ?? 0;
/**
 * The ghosts of a slice of the dome's wall, (x0, z0, x1, z1) and the height each starts at: beside
 * the second tube, where it comes through the drum, the slice reaches the tube's wall (no crack
 * short of it) and goes on past it only over the tube's roof.
 */
export const flush = (p: number[]): [number[], number][] => {
  const [x0, z0, x1, z1] = p;
  const [u0, w0, w1] = [UX0 - DOME[0], UZ0 - DOME[1], TZ0 - DOME[1]];
  if (!(x0 < u0 && u0 < x1 + 1 && w0 < z1 && z0 < w1)) {
    return [[p, mouth(p)]];
  }
  return [
    [[x0, z0, u0, z1], 0],
    ...(x1 > u0 ? [[[u0, z0, x1, z1], TY] as [number[], number]] : []),
  ];
};

/** A ghost box about the dome's centre, (x0, z0, x1, z1) from y0 to y1. */
export const ghost = (
  [x0, z0, x1, z1]: number[],
  y0: number,
  y1: number,
  top: number = CONCRETE,
  side = top,
): Brush => ({
  ...box(DOME[0] + x0, y0, DOME[1] + z0, DOME[0] + x1, y1, DOME[1] + z1, top, side),
  ghost: true,
});

/**
 * Stairs from `a` to `b` along z (axis 2) or x (0), across `w0` to `w1`, rising from `y` to `top`
 * in steps of at most RISE, each a solid from `y`.
 */
export const stairs = (
  axis: 0 | 2,
  a: number,
  b: number,
  w0: number,
  w1: number,
  y: number,
  top: number,
): Brush[] => {
  const n = Math.ceil((top - y) / RISE);
  return Array.from({ length: n }, (_, i) => {
    const [s, t] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n].sort((p, q) => p - q);
    const up = y + ((top - y) * (i + 1)) / n;
    return axis ? box(w0, y, s, w1, up, t, CONCRETE) : box(s, y, w0, t, up, w1, CONCRETE);
  });
};

/**
 * A wall along the axis k from a to b, between p and q across, up to y: a doorway H high in each
 * gap (from, to). A gap of no width only cuts the wall in two: vision.ts stripes a wall of 8 m.
 */
const wall = (
  k: 0 | 2,
  a: number,
  b: number,
  p: number,
  q: number,
  y: number,
  gaps: number[][] = [],
): Brush[] => {
  const piece = (s: number, t: number, y0: number) =>
    k ? box(p, y0, s, q, y, t, CONCRETE) : box(s, y0, p, t, y, q, CONCRETE);
  return [...gaps, [b, b]].flatMap(([s, t], i, l) => [
    piece(i ? l[i - 1][1] : a, s, 0),
    ...(t > s ? [piece(s, t, H)] : []),
  ]);
};

/** A module: a roof slab on four walls, with the gaps of the walls at its low z, high z, low x and high x. */
export const room = (
  { min: [x0, , z0], max: [x1, y, z1] }: Bx,
  gaps: number[][][],
  crate: Brush,
): Brush[] => [
  box(x0, ROOM, z0, x1, y, z1, HULL, CONCRETE),
  ...wall(0, x0, x1, z0, z0 + T, ROOM, gaps[0]),
  ...wall(0, x0, x1, z1 - T, z1, ROOM, gaps[1]),
  ...wall(2, z0 + T, z1 - T, x0, x0 + T, ROOM, gaps[2]),
  ...wall(2, z0 + T, z1 - T, x1 - T, x1, ROOM),
  crate,
];
