// Textured pieces of map scenery: a quad on a map texture (TEX), its texture laid in metres as
// render/level.ts level() lays a brush's, a wall, a level quad and a prism of n sides on one, and a
// glowing quad. First written for the Dictator's palace (palace/), moved into the kit so other maps'
// scenery shares them (the main session's brief, 2026-12-19).
import type { Vec3 } from '../mesh';
import { cross, sub, unit } from '../mesh';
import { quad, vertex } from '../shape/emit';

/** Every vertex packs its light as render/level.ts level() does: 1 + 2 × the tint's index in the palette. */
export const lightOf = (pal: Vec3[], tint?: Vec3): number =>
  1 + 2 * Math.max(0, tint ? pal.map(String).indexOf(`${tint}`) : 0);

/**
 * The quad of corners `p` (in order round it) on the texture `tex`, facing `n`, its texture `u`
 * along the unit `du` and `v` along `dv` in metres times `k`, lit as `light` (lightOf())
 */
export const texQuad = (
  out: number[],
  p: Vec3[],
  n: Vec3,
  tex: number,
  light: number,
  du: Vec3,
  dv: Vec3,
  k = 1,
) => {
  const uv = (q: Vec3) => [
    k * (q[0] * du[0] + q[1] * du[1] + q[2] * du[2]),
    k * (q[0] * dv[0] + q[1] * dv[1] + q[2] * dv[2]),
  ];
  quad(
    p,
    () => n,
    i => {
      const [u, v] = uv(p[i]);
      out.push(...p[i], ...n, u, v, tex, light);
    },
  );
};

/** The quad's own normal from its first three corners, turned toward `toward`. */
export const normalOf = (p: Vec3[], toward: Vec3): Vec3 => {
  const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
  return n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
};

/**
 * A vertical wall quad from (x0, z0) to (x1, z1), `y0` to `y1` high, facing `toward` (a horizontal
 * direction), on the texture `tex`: u along the wall, v up.
 */
export const texWall = (
  out: number[],
  [x0, z0]: [number, number],
  [x1, z1]: [number, number],
  y0: number,
  y1: number,
  toward: Vec3,
  tex: number,
  light: number,
  k = 1,
) => {
  const p: Vec3[] = [
    [x0, y0, z0],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z0],
  ];
  const n = normalOf(p, toward);
  const len = Math.hypot(x1 - x0, z1 - z0) || 1;
  texQuad(out, p, n, tex, light, [(x1 - x0) / len, 0, (z1 - z0) / len], [0, 1, 0], k);
};

/** A level quad from (x0, z0) to (x1, z1) at height y, facing up (or down with `down`). */
export const texLevel = (
  out: number[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  tex: number,
  light: number,
  down = false,
  k = 1,
) =>
  texQuad(
    out,
    [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ],
    [0, down ? -1 : 1, 0],
    tex,
    light,
    [1, 0, 0],
    [0, 0, 1],
    k,
  );

/**
 * A prism of `n` sides round (x, z), `r` to its corners, from `y0` to `y1`, on the texture `tex`:
 * its sides and its top. The texture runs round it in metres.
 */
export const texPrism = (
  out: number[],
  x: number,
  z: number,
  r: number,
  y0: number,
  y1: number,
  n: number,
  tex: number,
  light: number,
) => {
  const at = (i: number): [number, number] => {
    const a = ((i + 0.5) * 2 * Math.PI) / n;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const m: Vec3 = [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z];
    texWall(out, a, b, y0, y1, m, tex, light);
    texQuad(
      out,
      [
        [x, y1, z],
        [x, y1, z],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      [0, 1, 0],
      tex,
      light,
      [1, 0, 0],
      [0, 0, 1],
    );
  }
};

/** A glowing quad (layer -2): its corners' colours `rgb`, one each or one for all. */
export const glowQuad = (out: number[], p: Vec3[], n: Vec3, rgb: number[] | number[][]) => {
  const c = (i: number) => (Array.isArray(rgb[0]) ? (rgb as number[][])[i] : (rgb as number[]));
  quad(
    p,
    () => n,
    i => vertex(out, p[i], n, c(i), -2),
  );
};
