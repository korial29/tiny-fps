// The buildings' pieces, on the kit (mesh.ts, shape/): a block with bevelled edges in a flat colour
// or on a map texture, a rod between two points, a lathed piece on an axis, paint on a level top.
import { tri } from '../../../src/client/flag/flag';
import { basis } from '../../../src/client/mesh';
import type { Vec3 } from '../../../src/client/mesh';
import { layer } from '../../../src/client/shape/emit';
import { lathe, rod } from '../../../src/client/shape/lathe';
import { facets } from '../../../src/client/shape/sweep';
import { texSweep } from '../../../src/client/shape/textured';
import type { Box } from '../../../src/shared/tactics/buildings/data';

/** The light of a textured vertex: Highline has no tints, so the palette's first (lightOf()). */
const LIGHT = 1;

/** The plan of (x0, z0)..(x1, z1) with its four corners cut by `c`, round it. */
export const cut = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  c: number,
): [number, number][] => [
  [x0 + c, z0],
  [x1 - c, z0],
  [x1, z0 + c],
  [x1, z1 - c],
  [x1 - c, z1],
  [x0 + c, z1],
  [x0, z1 - c],
  [x0, z0 + c],
];

/**
 * A block of one colour from `lo` to `hi`, its upright edges and the edges of its top bevelled by
 * `b`, flat shaded; no bottom (it stands on something). On layer -2 with `glow`.
 */
export const block = (out: number[], [lo, hi]: Box, b: number, rgb: number[], glow = false) => {
  const from = out.length;
  const ring = (y: number, i: number): Vec3[] =>
    cut(lo[0] + i, lo[2] + i, hi[0] - i, hi[2] - i, b).map(([x, z]): Vec3 => [x, y, z]);
  const top = ring(hi[1], b);
  facets(out, [ring(lo[1], 0), ring(hi[1] - b, 0), top], () => rgb);
  const mid: Vec3 = [(lo[0] + hi[0]) / 2, hi[1], (lo[2] + hi[2]) / 2];
  top.forEach((p, k) => {
    const q = top[(k + 1) % top.length];
    // Wound to face up: (q - mid) x (p - mid) points along +y when the plan turns from +x to +z.
    tri(out, mid, q, p, rgb);
  });
  if (glow) {
    layer(out, from, -2);
  }
};

/** A block on the map texture `tex` (TEX), bevelled by `b` round its top and its upright edges. */
export const texBlock = (out: number[], [lo, hi]: Box, b: number, tex: number) =>
  texSweep(
    out,
    cut(lo[0], lo[2], hi[0], hi[2], b),
    [
      [0, lo[1]],
      [0, hi[1] - b],
      [-b, hi[1]],
    ],
    tex,
    LIGHT,
    true,
  );

/** A rod of radius `r` from `a` to `b` (cut flat), in `rgb`, on layer -2 with `glow`. */
export const bar = (out: number[], a: Vec3, b: Vec3, r: number, rgb: number[], glow = false) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const up = Math.abs(d[1]) < 0.9 * Math.hypot(d[0], d[1], d[2]);
  rod(out, 1, a, b, up ? [0, 1, 0] : [1, 0, 0], r, rgb, glow ? -2 : -1);
};

/**
 * A lathed piece: `profile` [radius, length] from back to front along the way `yaw` and `pitch`
 * face (basis()), from `at`, in `rgb`, 7 + `more` sides round.
 */
export const turned = (
  out: number[],
  profile: [number, number][],
  at: Vec3,
  yaw: number,
  pitch: number,
  rgb: number[],
  more = 5,
  glow = false,
) => lathe(out, profile, 1, at, rgb, glow ? -2 : -1, basis(yaw, pitch), 1, more);

/** A sphere of radius `r` at `at` (a lamp's bulb), glowing with `glow`. */
export const ball = (out: number[], at: Vec3, r: number, rgb: number[], glow = true) =>
  turned(
    out,
    Array.from({ length: 7 }, (_, i): [number, number] => {
      const t = (i / 6) * Math.PI;
      return [r * Math.sin(t), r - r * Math.cos(t)];
    }),
    [at[0], at[1], at[2] + r],
    0,
    0,
    rgb,
    1,
    glow,
  );

/** Paint on a level top at `y`: the quad (x0, z0)..(x1, z1), facing up. */
export const paint = (
  out: number[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  rgb: number[],
) => {
  tri(out, [x0, y, z0], [x0, y, z1], [x1, y, z1], rgb);
  tri(out, [x0, y, z0], [x1, y, z1], [x1, y, z0], rgb);
};
