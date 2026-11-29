// Rounded boxes for the bunker's things (the user, 2026-11-29: "no squares or cubes in the decor,
// round every corner"): a box whose edges and corners are cut by one chamfer, each cut's vertices
// carrying the normals of the faces it joins, so that the light rolls round it as round a fillet.
// 132 vertices a box against a plain box's 36; a box under MIN thick stays plain (paint, labels,
// seams), where a fillet would not show.
import type { Vec3 } from '../mesh';
import { slab, vert } from '../station/kit';
import type { Out } from '../station/kit';

/** Under this thickness, metres, a box stays square. */
const MIN = 0.025;
/** The largest fillet, metres. */
const MAX = 0.08;

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

/**
 * A rounded box round its middle `c` along the unit axes `axes`, `h` its half sizes on them, a
 * flat colour on `layer`; `r` the fillet, by default a third of its least half size up to MAX.
 */
export const rbox = (
  o: Out,
  c: Vec3,
  axes: [Vec3, Vec3, Vec3],
  h: Vec3,
  rgb: number[],
  layer = -1,
  r = Math.min(MAX, Math.min(...h) * 0.6),
) => {
  const inner = h.map(v => v - r);
  /** A point of the inner box's corner (signs s) pushed out by r along `n` (a sum of axes). */
  const pt = (s: Vec3, n: Vec3): Vec3 =>
    [0, 1, 2].map(
      k =>
        c[k] +
        s[0] * inner[0] * axes[0][k] +
        s[1] * inner[1] * axes[1][k] +
        s[2] * inner[2] * axes[2][k] +
        r * n[k],
    ) as Vec3;
  /** The world direction of axis a, signed. */
  const dir = (a: number, s: number): Vec3 => axes[a].map(v => v * s) as Vec3;
  /** A triangle wound to face out from the middle. */
  const tri = (p: Vec3[], n: Vec3[]) => {
    const [a, b, d] = p;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [0, 1, 2].map(k => (a[k] + b[k] + d[k]) / 3 - c[k]);
    const order = x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) {
      vert(o, p[i], n[i], rgb, layer);
    }
  };
  const quad = (p: Vec3[], n: Vec3[]) => {
    tri([p[0], p[1], p[2]], [n[0], n[1], n[2]]);
    tri([p[0], p[2], p[3]], [n[0], n[2], n[3]]);
  };
  // The faces: each its four inner corners pushed out along its normal.
  for (let a = 0; a < 3; a++) {
    const [b, d] = [(a + 1) % 3, (a + 2) % 3];
    for (const s of [-1, 1]) {
      const n = dir(a, s);
      const corner = (sb: number, sd: number): Vec3 => {
        const q: Vec3 = [0, 0, 0];
        q[a] = s;
        q[b] = sb;
        q[d] = sd;
        return pt(q, n);
      };
      quad([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], [n, n, n, n]);
      // The edges along d between this face and its neighbours across b (each edge once: a < b's).
      for (const sb of [-1, 1]) {
        if (a > b) {
          continue;
        }
        const m = dir(b, sb);
        const e = (sd: number, nn: Vec3): Vec3 => {
          const q: Vec3 = [0, 0, 0];
          q[a] = s;
          q[b] = sb;
          q[d] = sd;
          return pt(q, nn);
        };
        quad([e(-1, n), e(1, n), e(1, m), e(-1, m)], [n, n, m, m]);
      }
      // ... and across d.
      for (const sd of [-1, 1]) {
        if (a > d) {
          continue;
        }
        const m = dir(d, sd);
        const e = (sb: number, nn: Vec3): Vec3 => {
          const q: Vec3 = [0, 0, 0];
          q[a] = s;
          q[b] = sb;
          q[d] = sd;
          return pt(q, nn);
        };
        quad([e(-1, n), e(1, n), e(1, m), e(-1, m)], [n, n, m, m]);
      }
    }
  }
  // The corners: a triangle each, between its three faces.
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const q: Vec3 = [sx, sy, sz];
        const ns = [dir(0, sx), dir(1, sy), dir(2, sz)];
        tri(
          ns.map(n => pt(q, n)),
          ns,
        );
      }
    }
  }
};

/** An axis-aligned rounded box from a to b (any order); a thin one stays a plain box. */
export const rounded = (o: Out, a: Vec3, b: Vec3, rgb: number[], layer = -1) => {
  const lo = [0, 1, 2].map(k => Math.min(a[k], b[k])) as Vec3;
  const hi = [0, 1, 2].map(k => Math.max(a[k], b[k])) as Vec3;
  const h = [0, 1, 2].map(k => (hi[k] - lo[k]) / 2) as Vec3;
  if (Math.min(...h) * 2 < MIN) {
    slab(o, lo, hi, rgb, layer);
    return;
  }
  rbox(o, [0, 1, 2].map(k => (lo[k] + hi[k]) / 2) as Vec3, [X, Y, Z], h, rgb, layer);
};
