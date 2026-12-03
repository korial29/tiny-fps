import { sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';

/**
 * A surface of revolution about `d` (unit) through `at`: `prof` its rows, each how far along `d`,
 * its radius and the colour of the band from the row before. `e` is a unit across `d`. Normals
 * are smooth round it, outward; no row may share the one before's `s` (a step is a slope).
 */
export const lathe = (
  out: number[],
  at: Vec3,
  d: Vec3,
  e: Vec3,
  prof: [number, number, Vec3?][],
  n: number,
) => {
  const f: Vec3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
  const point = (a: number, s: number, r: number): Vec3 => {
    const [c, w] = [Math.cos(a) * r, Math.sin(a) * r];
    return [0, 1, 2].map(k => at[k] + d[k] * s + e[k] * c + f[k] * w) as Vec3;
  };
  for (let k = 1; k < prof.length; k++) {
    const [s0, r0] = prof[k - 1];
    const [s1, r1, rgb = [0, 0, 0]] = prof[k];
    const [ds, dr] = [Math.abs(s1 - s0), (r1 - r0) * Math.sign(s1 - s0)];
    const normal = (a: number) =>
      unit([0, 1, 2].map(j => (e[j] * Math.cos(a) + f[j] * Math.sin(a)) * ds - d[j] * dr) as Vec3);
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(2 * Math.PI * i) / n, (2 * Math.PI * (i + 1)) / n];
      const corners: [Vec3, Vec3][] = [
        [point(a0, s0, r0), normal(a0)],
        [point(a1, s0, r0), normal(a1)],
        [point(a1, s1, r1), normal(a1)],
        [point(a0, s1, r1), normal(a0)],
      ];
      for (const [x, y, z] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [p, q, r] = [corners[x], corners[y], corners[z]];
        const [u, v] = [sub(q[0], p[0]), sub(r[0], p[0])];
        const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const m = p[1];
        for (const [c, nm] of g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0 ? [p, r, q] : [p, q, r]) {
          out.push(...c, ...nm, rgb[0], rgb[1], -1, rgb[2]);
        }
      }
    }
  }
};

/** A flat disc of radius `r` facing `d` (unit) at `at`, `e` a unit across it. */
export const disc = (
  out: number[],
  at: Vec3,
  d: Vec3,
  e: Vec3,
  r: number,
  n: number,
  rgb: Vec3,
) => {
  const f: Vec3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
  const rim = (a: number) =>
    [0, 1, 2].map(k => at[k] + (e[k] * Math.cos(a) + f[k] * Math.sin(a)) * r) as Vec3;
  for (let i = 0; i < n; i++) {
    const [p, q] = [rim((2 * Math.PI * i) / n), rim((2 * Math.PI * (i + 1)) / n)];
    const [u, v] = [sub(p, at), sub(q, at)];
    const g = u[1] * v[2] - u[2] * v[1];
    const h = u[2] * v[0] - u[0] * v[2];
    const l = u[0] * v[1] - u[1] * v[0];
    const tri = g * d[0] + h * d[1] + l * d[2] < 0 ? [at, q, p] : [at, p, q];
    for (const c of tri) {
      out.push(...c, ...d, rgb[0], rgb[1], -1, rgb[2]);
    }
  }
};
