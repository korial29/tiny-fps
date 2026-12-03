import type { Vec3 } from '../mesh';

/** A vertex of a style at rest on the man's head: its place, its normal, how light it is, how much it sways. */
export type V = number[];

/** Triangles (three V each) of a grid of rows of V, its normals smooth, facing away from `mid`; `wrap` joins each row's ends. */
export const sheet = (out: V[], rows: V[][], wrap: boolean, mid: Vec3) => {
  const n = rows[0].length;
  const at = (r: number, i: number) =>
    rows[Math.min(Math.max(r, 0), rows.length - 1)][
      wrap ? (i + n) % n : Math.min(Math.max(i, 0), n - 1)
    ];
  rows.forEach((row, r) =>
    row.forEach((v, i) => {
      const [a, b, c, d] = [at(r, i - 1), at(r, i + 1), at(r - 1, i), at(r + 1, i)];
      const [u, w] = [
        [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
      ];
      let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const out = [v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]];
      if (Math.hypot(...m) < 1e-12) {
        m = out;
      }
      const s =
        (m[0] * out[0] + m[1] * out[1] + m[2] * out[2] < 0 ? -1 : 1) * (Math.hypot(...m) || 1);
      [v[3], v[4], v[5]] = [m[0] / s, m[1] / s, m[2] / s];
    }),
  );
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < (wrap ? n : n - 1); i++) {
      const [a, b, c, d] = [
        rows[r][i],
        rows[r][(i + 1) % n],
        rows[r + 1][(i + 1) % n],
        rows[r + 1][i],
      ];
      for (const tri of [
        [a, b, c],
        [a, c, d],
      ]) {
        const [p, q, s] = tri;
        const f = [
          (q[1] - p[1]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[1] - p[1]),
          (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]),
          (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]),
        ];
        if (Math.hypot(...f) < 1e-12) {
          continue;
        }
        // Wound as its normal faces.
        out.push(...(f[0] * p[3] + f[1] * p[4] + f[2] * p[5] >= 0 ? [p, q, s] : [p, s, q]));
      }
    }
  }
};
