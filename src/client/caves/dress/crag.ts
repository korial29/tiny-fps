// A hewn rock of the skin's own stone (rock/glsl.ts), to break an edge or stand on a rim.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { noise3 } from '../skin';
import { add } from './shapes';

/** A rounded rock standing on `at`, `r` wide and `h` high, uneven, of the skin's own stone with `green` of moss (0 to 1). */
export const crag = (
  out: number[],
  at: Vec3,
  r: number,
  h: number,
  slot: number,
  l: number,
  green = 0,
) => {
  const [N, M] = [7, 11];
  const p = (i: number, j: number): Vec3 => {
    const [a, b] = [(Math.PI * i) / N, (2 * Math.PI * (j % M)) / M];
    const d: Vec3 = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
    const k = 1 + 0.42 * noise3(at[0] + d[0] * r, at[1] + d[1] * r, at[2] + d[2] * r, 0.8 * r, 7);
    return [at[0] + d[0] * r * k, at[1] + h * (0.35 + 0.65 * d[1] * k), at[2] + d[2] * r * k];
  };
  const e = 1e-3;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)];
      const mid = q.reduce((s, c) => add(s, c, 0.25), [0, 0, 0] as Vec3);
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const n = t.map(v => {
          const o = add(q[v], at, -1);
          return unit([o[0] / r + e, (o[1] - 0.35 * h) / h, o[2] / r]);
        });
        // Its corners' way out bent to the face's own, so that it is hewn and not a ball.
        const face = unit(add(mid, [at[0], at[1] + 0.35 * h, at[2]], -1));
        const [a, b, c] = t.map(v => q[v]);
        const cr: Vec3 = [
          (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
          (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
          (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        ];
        if (Math.hypot(...cr) < 1e-6) {
          continue;
        }
        const s = cr[0] * face[0] + cr[1] * face[1] + cr[2] * face[2] < 0 ? -1 : 1;
        const m = unit([cr[0] * s, cr[1] * s, cr[2] * s]);
        for (const v of s < 0 ? [0, 2, 1] : [0, 1, 2]) {
          out.push(...q[t[v]], ...unit(add(n[v], m, 0.8)), 0, green, TEX.ROCK, 2 * slot + l);
        }
      }
    }
  }
};
