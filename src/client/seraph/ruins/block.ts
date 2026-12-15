// Seraphfall's ruins (docs/SERAPH.md): one squared stone, the brick every wall, pier, voussoir and
// heap of rubble is laid from. A box turned any way, its face bevelled all round; its flanks drawn
// only where they show (a loose stone, the top of a course, an edge), its back never.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { put } from '../mesh';

export type Block = {
  /** Its middle, and its axes: along the face, up the face, and out of the face toward who sees it. */
  c: Vec3;
  u: Vec3;
  v: Vec3;
  n: Vec3;
  /** Half its length, height and depth. */
  half: number[];
  /** How narrow its top end is against its foot along u (a voussoir's wedge): 1 square. */
  taper?: number;
  bevel: number;
  /** Draw its flanks, and its back. */
  flanks: boolean;
  back?: boolean;
};

const at = (b: Block, x: number, y: number, z: number): Vec3 => {
  const k = y > 0 && b.taper ? 1 - (1 - b.taper) * (y / b.half[1] + 1) * 0.5 : 1;
  const xx = x * k;
  return [0, 1, 2].map(i => b.c[i] + b.u[i] * xx + b.v[i] * y + b.n[i] * z) as Vec3;
};

/** A quad from four corners round, its normal and its colour at each place. */
const quad = (
  o: number[],
  q: Vec3[],
  m: Vec3,
  paint: (p: Vec3, m: Vec3) => number[],
  layer: number,
) => {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    put(o, [q[i], m, paint(q[i], m)], layer);
  }
};

const mix = (a: Vec3, b: Vec3, k = 1): Vec3 =>
  unit([a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]);

/** Stone `b` into `o`, painted by `paint` at each corner (place, normal), on `layer`. */
export const block = (o: number[], b: Block, paint: (p: Vec3, m: Vec3) => number[], layer = -1) => {
  const [hu, hv, hd] = b.half;
  const e = Math.min(b.bevel, hu / 2, hv / 2, hd / 2);
  // The face, inset by the bevel; the bevel's ring round it; the flanks behind.
  const face = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  quad(
    o,
    face.map(([x, y]) => at(b, x * (hu - e), y * (hv - e), hd)),
    b.n,
    paint,
    layer,
  );
  const neg = (a: Vec3): Vec3 => [-a[0], -a[1], -a[2]];
  // Each edge of the face (two of its corners, in order) and the way its flank looks.
  const sides: [Vec3, number, number][] = [
    [b.v, 2, 3],
    [b.u, 1, 2],
    [neg(b.v), 0, 1],
    [neg(b.u), 3, 0],
  ];
  for (const [dir, i, j] of sides) {
    const [p0, p1] = [face[i], face[j]];
    const inner = [p0, p1].map(([x, y]) => at(b, x * (hu - e), y * (hv - e), hd));
    const outer = [p0, p1].map(([x, y]) => at(b, x * hu, y * hv, hd - e));
    quad(o, [inner[0], inner[1], outer[1], outer[0]], mix(b.n, dir), paint, layer);
    if (b.flanks) {
      const deep = [p0, p1].map(([x, y]) => at(b, x * hu, y * hv, -hd));
      quad(o, [outer[0], outer[1], deep[1], deep[0]], unit(dir), paint, layer);
    }
  }
  if (b.back) {
    quad(
      o,
      face.map(([x, y]) => at(b, x * hu, y * hv, -hd)),
      neg(b.n),
      paint,
      layer,
    );
  }
};

/** Axes `u`, `v`, `n` turned by `yaw` about `v`, then by `roll` about `n` and by `pitch` about `u` (radians, small). */
export const turned = (u: Vec3, v: Vec3, n: Vec3, yaw: number, roll: number, pitch = 0) => {
  const rot = (a: Vec3, b: Vec3, t: number): [Vec3, Vec3] => {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return [
      [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s],
      [b[0] * c - a[0] * s, b[1] * c - a[1] * s, b[2] * c - a[2] * s],
    ];
  };
  [u, n] = rot(u, n, yaw);
  [u, v] = rot(u, v, roll);
  [v, n] = rot(v, n, pitch);
  return { u, v, n };
};
