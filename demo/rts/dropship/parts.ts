// The dropship's pieces on the kit (shape/sweep.ts facets, mesh.ts smooth and place): a slab with
// chamfered edges in any orientation, an armour plate laid on a flat face, a lathed piece on an
// axis. Model space as in data.ts.
import { DETAIL, dress, place, smooth } from '../../../src/client/mesh';
import type { Vec3 } from '../../../src/client/mesh';
import { layer } from '../../../src/client/shape/emit';
import { tri } from '../../../src/client/flag/flag';
import { facets } from '../../../src/client/shape/sweep';

export type Axes = [Vec3, Vec3, Vec3];
/** The model's own axes: right, up, back (z), the order slab() reads them in. */
export const LEVEL: Axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const at = (c: Vec3, [X, Y, Z]: Axes, x: number, y: number, z: number): Vec3 => [
  c[0] + X[0] * x + Y[0] * y + Z[0] * z,
  c[1] + X[1] * x + Y[1] * y + Z[1] * z,
  c[2] + X[2] * x + Y[2] * y + Z[2] * z,
];

/** The rectangle ±hx by ±hy with its corners cut by `b` (none at 0), round from +x. */
const cut = (hx: number, hy: number, b: number): [number, number][] =>
  b
    ? [
        [hx, -hy + b],
        [hx, hy - b],
        [hx - b, hy],
        [-hx + b, hy],
        [-hx, hy - b],
        [-hx, -hy + b],
        [-hx + b, -hy],
        [hx - b, -hy],
      ]
    : [
        [hx, -hy],
        [hx, hy],
        [-hx, hy],
        [-hx, -hy],
      ];

/**
 * A slab of half-sizes `h` round `c` along `axes` (X, Y, Z), flat shaded in `rgb` on layer `l`:
 * its four long edges (along Z) chamfered by `b`, and its two ends too unless `flat`; a plain box
 * (12 triangles) at `b` 0.
 */
export const slab = (
  out: number[],
  c: Vec3,
  axes: Axes,
  [hx, hy, hz]: Vec3,
  b: number,
  rgb: number[],
  l = -1,
  flat = false,
) => {
  const from = out.length;
  const ring = (z: number, i: number) =>
    cut(hx - i, hy - i, b && Math.max(0.001, b - i)).map(([x, y]) => at(c, axes, x, y, z));
  if (!b) {
    const [p, q] = [ring(-hz, 0), ring(hz, 0)];
    facets(out, [p, q], () => rgb);
    box4(out, p, at(c, axes, 0, 0, 0), rgb);
    box4(out, q, at(c, axes, 0, 0, 0), rgb);
  } else {
    const ends = (z: number) =>
      flat ? [ring(z, 0)] : z < 0 ? [ring(z, b), ring(z + b, 0)] : [ring(z - b, 0), ring(z, b)];
    facets(
      out,
      [[at(c, axes, 0, 0, -hz)], ...ends(-hz), ...ends(hz), [at(c, axes, 0, 0, hz)]],
      () => rgb,
    );
  }
  if (l != -1) {
    layer(out, from, l);
  }
};

/** A four-cornered end closed by two triangles, facing away from `mid`. */
const box4 = (out: number[], q: Vec3[], mid: Vec3, rgb: number[]) => {
  for (const [i, j, k] of [
    [0, 1, 2],
    [0, 2, 3],
  ]) {
    const [p, r, s] = [q[i], q[j], q[k]];
    const n = [
      (r[1] - p[1]) * (s[2] - p[2]) - (r[2] - p[2]) * (s[1] - p[1]),
      (r[2] - p[2]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[2] - p[2]),
      (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]),
    ];
    const away = n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1]) + n[2] * (p[2] - mid[2]) > 0;
    tri(out, p, away ? r : s, away ? s : r, rgb);
  }
};

/**
 * An armour plate on the flat face from `p` to `q` (two points of a section, x and y) between the
 * stations z0 and z1: inset by `gap` all round (the panel line), `t` thick, its top edges
 * chamfered; standing out on the side away from `mid` (the section's middle, x and y).
 */
export const plate = (
  out: number[],
  p: number[],
  q: number[],
  z0: number,
  z1: number,
  mid: number[],
  gap: number,
  t: number,
  rgb: number[],
  lod = 2,
) => {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const len = Math.hypot(dx, dy);
  const X: Vec3 = [dx / len, dy / len, 0];
  let Y: Vec3 = [-X[1], X[0], 0];
  const [mx, my] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if (Y[0] * (mx - mid[0]) + Y[1] * (my - mid[1]) < 0) {
    Y = [-Y[0], -Y[1], 0];
  }
  const [hx, hz] = [len / 2 - gap, Math.abs(z1 - z0) / 2 - gap];
  const e = Math.min(t * 0.8, hx / 3);
  // Its section: square at the foot (buried in the face), its top edges chamfered.
  const sec = (z: number) =>
    (lod
      ? [
          [-hx, 0],
          [hx, 0],
          [hx, t - e],
          [hx - e, t],
          [-hx + e, t],
          [-hx, t - e],
        ]
      : [
          [-hx, 0],
          [hx, 0],
          [hx, t],
          [-hx, t],
        ]
    ).map(([x, y]): Vec3 => [mx + X[0] * x + Y[0] * y, my + X[1] * x + Y[1] * y, z]);
  const zm = (z0 + z1) / 2;
  const [za, zb] = [zm - hz, zm + hz];
  const [ya, yb] = [sec(za), sec(zb)];
  const centre = (r: Vec3[]): Vec3 => [
    r.reduce((s, p) => s + p[0], 0) / r.length,
    r.reduce((s, p) => s + p[1], 0) / r.length,
    r[0][2],
  ];
  facets(out, [[centre(ya)], ya, yb, [centre(yb)]], () => rgb);
};

/**
 * A lathed piece: `profile` [radius, length] along `axes`' third (its forward, -z of place()) from
 * `c`, `sides` round, smooth shaded in `rgb` on layer `l`.
 */
export const turned = (
  out: number[],
  profile: [number, number][],
  sides: number,
  c: Vec3,
  axes: Axes,
  rgb: number[],
  l = -1,
) => {
  const from = out.length;
  place(out, dress(smooth(profile, sides), [1, 1, 1]), c, axes, [0, 0, 0], 1, rgb);
  layer(out, from, l);
};

/** Sides round for a level of detail (0 far, 2 near) of a piece of radius `r` metres. */
export const sidesOf = (lod: number, r: number) =>
  Math.max(DETAIL[lod][0], Math.round(DETAIL[lod][0] * (0.6 + r)));
