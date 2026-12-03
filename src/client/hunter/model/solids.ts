import { TWILL, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { silver } from '../constants';
import { alloy, rim } from './constants';
import type { Frame, Model, Surface } from './types';
import { panel } from './surface';

/** `surface` as a panel whose faces look away from `core`. */
export function facing(
  m: Model,
  surface: Surface,
  cols: number,
  rows: number,
  tint: Vec3,
  core: Vec3,
) {
  const du = sub(surface(0.501, 0.5), surface(0.499, 0.5));
  const dv = sub(surface(0.5, 0.501), surface(0.5, 0.499));
  const d = sub(surface(0.5, 0.5), core);
  const side =
    (dv[1] * du[2] - dv[2] * du[1]) * d[0] +
    (dv[2] * du[0] - dv[0] * du[2]) * d[1] +
    (dv[0] * du[1] - dv[1] * du[0]) * d[2];
  panel(m, surface, cols, rows, tint, side < 0, TWILL);
}
export const blend = (p: Vec3, q: Vec3, t: number): Vec3 =>
  p.map((x, k) => x + (q[k] - x) * t) as Vec3;
/** A flat-sided block through two rectangles, each four corners in the same order around. */
export function block(m: Model, a: Vec3[], b: Vec3[], tint: Vec3) {
  const core = [0, 1, 2].map(k => [...a, ...b].reduce((sum, p) => sum + p[k], 0) / 8) as Vec3;
  const face = (p: Vec3, q: Vec3, r: Vec3, s: Vec3) =>
    facing(m, (u, v) => blend(blend(p, q, u), blend(r, s, u), v), 1, 1, tint, core);
  face(a[0], a[1], a[3], a[2]);
  face(b[0], b[1], b[3], b[2]);
  for (let i = 0; i < 4; i++) {
    face(a[i], a[(i + 1) % 4], b[i], b[(i + 1) % 4]);
  }
}
const cross = (p: Vec3, q: Vec3): Vec3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];
/** Points from `a` (t = 0) to `b` (t = 1), offset to the side (along × `ref`) and up from it. */
export const frame = (a: Vec3, b: Vec3, ref: Vec3): Frame => {
  const along = unit(sub(b, a));
  const right = unit(cross(along, ref));
  const above = cross(right, along);
  return (t, side, rise) =>
    blend(a, b, t).map((x, k) => x + side * right[k] + rise * above[k]) as Vec3;
};
/**
 * A shell lofted through chamfered sections of `at`, each [t, half width, low, high, chamfer]:
 * flat facets, so every chamfer catches its own light.
 */
export function hull(m: Model, at: Frame, stations: number[][], tint: Vec3) {
  const rings = stations.map(([t, w, lo, hi, c]): Vec3[] => [
    at(t, c - w, lo),
    at(t, w - c, lo),
    at(t, w, lo + c),
    at(t, w, hi - c),
    at(t, w - c, hi),
    at(t, c - w, hi),
    at(t, -w, hi - c),
    at(t, -w, lo + c),
  ]);
  const middle = (points: Vec3[]) =>
    [0, 1, 2].map(k => points.reduce((sum, p) => sum + p[k], 0) / points.length) as Vec3;
  const face = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, core: Vec3) =>
    facing(m, (u, v) => blend(blend(p, q, u), blend(r, s, u), v), 1, 1, tint, core);
  const all = middle(rings.flat());
  for (const r of [rings[0], rings[rings.length - 1]]) {
    face(r[0], r[1], r[3], r[2], all);
    face(r[0], r[3], r[7], r[4], all);
    face(r[7], r[4], r[6], r[5], all);
  }
  for (let j = 1; j < rings.length; j++) {
    const [a, b] = [rings[j - 1], rings[j]];
    const core = middle([...a, ...b]);
    for (let i = 0; i < 8; i++) {
      face(a[i], a[(i + 1) % 8], b[i], b[(i + 1) % 8], core);
    }
  }
}
/**
 * A drum about the axis `across` through `centre`: its wall, stepped rings on both faces,
 * `treads` raised bars across the wall and `bolts` round each face at `ring` from the axis.
 */
export function drum(
  m: Model,
  centre: Vec3,
  across: Vec3,
  fore: Vec3,
  up: Vec3,
  radius: number,
  half: number,
  faces: [number, number, number, number, Vec3][],
  treads = 0,
  bolts = 0,
  ring = 0,
) {
  const sides = [8, 16, 24][m.lod];
  const at = (r: number, angle: number, s: number): Vec3 =>
    centre.map(
      (x, k) => x + s * across[k] + r * (Math.cos(angle) * fore[k] + Math.sin(angle) * up[k]),
    ) as Vec3;
  facing(m, (u, v) => at(radius, 2 * Math.PI * u, half * (2 * v - 1)), sides, 1, alloy, centre);
  for (const s of [-1, 1]) {
    const behind = centre.map((x, k) => x - s * across[k]) as Vec3;
    for (const [r0, r1, s0, s1, tint] of faces) {
      facing(
        m,
        (u, v) => at(r0 + (r1 - r0) * v, 2 * Math.PI * u, s * (s0 + (s1 - s0) * v)),
        sides,
        1,
        tint,
        behind,
      );
    }
    for (let i = 0; i < bolts; i++) {
      const a = (2 * Math.PI * (i + 0.5)) / bolts;
      const z = radius * 0.075;
      const flat = faces[1][2];
      const square = (grow: number, out: number): Vec3[] =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => at(ring + i * z * grow, a + (j * z * grow) / ring, s * (flat + out)));
      block(m, square(1, -z), square(0.6, z), silver);
    }
  }
  for (let i = 0; i < treads; i++) {
    const a = (2 * Math.PI * i) / treads;
    const bar = (r: number, wide: number, reach: number): Vec3[] => [
      at(r, a - wide, -reach),
      at(r, a + wide, -reach),
      at(r, a + wide, reach),
      at(r, a - wide, reach),
    ];
    const wide = (0.42 * Math.PI) / treads;
    block(m, bar(radius * 0.9, wide, half * 0.82), bar(radius * 1.07, wide * 0.7, half * 0.7), rim);
  }
}
