// What the guards' plates are made of: a plate with its gold edges, a gold wire or ridge laid on one, a
// boss (guards/data/). Each piece is made once per level of detail, in the rest pose.
import { SCARRED, SCARRED_GILT, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { along } from '../shape/vec';
import { COLOR, EDGE } from './data/look';
import type { Look } from './data/look';
import { relief, steps } from './relief';
import type { Cell, Surface } from './relief';

/** A piece of the outfit `look` at a level of detail. */
export type Make = (lod: number, look: Look) => number[];

export const RAD = Math.PI / 180;
export const GOLD: Cell = [0, COLOR.gold, SCARRED_GILT];
export const BLACK: Cell = [0, COLOR.plate, SCARRED];
export const DARK: Cell = [0, COLOR.dark, -1];
/** `n` cells close up, fewer farther off. */
export const few = (n: number, lod: number, least = 1): number =>
  Math.max(least, Math.round(n * (lod > 2 ? 1 : lod ? 0.6 : 0.34)));
/** `n` cells from `a` to `b`, less an edge's width at each end, and those edges. */
export const within = (a: number, b: number, rim: readonly number[], n: number, lod: number) => [
  ...(rim[0] ? [a] : []),
  ...steps(a + rim[0], b - rim[1], few(n, lod)),
  ...(rim[1] ? [b] : []),
];
/** A place on the round of radii `x` and `z` at the turn `deg` and the height `y`, round the line at `at`. */
export const round = (at: number, x: number, z: number, deg: number, y: number): Vec3 => [
  at + x * Math.sin(deg * RAD),
  y,
  -z * Math.cos(deg * RAD),
];

/** A plate over the turns `u` and the other way `v`, gold along its foot, its two ends and its top as `rim` has them. */
export const lame = (
  o: number[],
  f: Surface,
  core: Vec3,
  u: readonly number[],
  v: readonly number[],
  /** The gold's width: at its foot (as `v`), its ends (as `u`), its top. */
  [foot, side, top = 0]: readonly number[],
  [nu, nv]: readonly number[],
  lod: number,
) => {
  const s = Math.sign(v[1] - v[0]);
  // Far off, the gold of its ends is under a pixel.
  const ends = lod ? side : 0;
  relief(o, {
    f,
    us: within(u[0], u[1], [ends, ends], nu, lod),
    vs: within(v[0], v[1], [s * top, s * foot], nv, lod),
    cell: (a, b) =>
      a < u[0] + ends || a > u[1] - ends || (v[1] - b) * s < foot || (b - v[0]) * s < top
        ? GOLD
        : BLACK,
    core,
    deep: EDGE,
  });
};

/** A smooth way through the places `pts` (Catmull-Rom), `t` from 0 to the last. */
export const through = (pts: readonly (readonly number[])[], t: number): number[] => {
  const i = Math.min(pts.length - 2, Math.floor(t));
  const k = t - i;
  const p = [i - 1, i, i + 1, i + 2].map(n => pts[Math.min(pts.length - 1, Math.max(0, n))]);
  return pts[0].map(
    (_, d) =>
      0.5 *
      (2 * p[1][d] +
        (p[2][d] - p[0][d]) * k +
        (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * k * k +
        (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * k * k * k),
  );
};

/** A ridge in `cell`'s colour along the way `at` (0 to 1) in `n` steps: `half` its width there, `up` how proud of the plate, which looks away from `core`. */
export const ridge = (
  o: number[],
  at: (t: number) => Vec3,
  core: Vec3 | ((p: Vec3) => Vec3),
  half: (t: number) => number,
  up: number,
  n: number,
  cell: Cell = GOLD,
) => {
  const ts = steps(0, 1, n);
  const from = (p: Vec3) => (typeof core === 'function' ? core(p) : core);
  relief(o, {
    f: (t, v) => {
      const p = at(t);
      const way = unit(sub(at(Math.min(1, t + 0.02)), at(Math.max(0, t - 0.02))));
      const out = unit(sub(p, from(p)));
      const side = unit(cross(out, way));
      return along(along(p, side, half(t) * v), out, v ? -0.002 : up);
    },
    us: ts,
    vs: [-1, 0, 1],
    cell: () => cell,
    core: from(at(ts[n >> 1])),
    deep: 0,
  });
};

/** A boss at `at` looking along `way`: rings [radius, how proud, its cell], from its middle out, on `n` sides; `shape` a side's own radius. */
export const boss = (
  o: number[],
  at: Vec3,
  way: Vec3,
  rings: readonly (readonly [r: number, up: number, cell: Cell])[],
  n: number,
  deep: number,
  shape: (i: number) => readonly number[] = i => [
    Math.sin((i * 2 * Math.PI) / n),
    Math.cos((i * 2 * Math.PI) / n),
  ],
) => {
  const d = unit(way);
  const x = unit(cross(d, [0, 1, 0]));
  const y = cross(x, d);
  const rs = [0.0004, ...rings.map(r => r[0])];
  relief(o, {
    f: (i, r) => {
      const [a, b] = shape(i);
      return along(along(at, x, a * r), y, b * r);
    },
    us: steps(0, n, n),
    vs: rs,
    cell: (_i, r) => {
      const [, up, [, rgb, layer]] = rings.find(q => r < q[0])!;
      return [up, rgb, layer];
    },
    core: along(at, d, -1),
    closed: true,
    deep,
  });
};
