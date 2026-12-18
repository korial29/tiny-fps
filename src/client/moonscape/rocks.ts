import { rockMid, rockOf } from '../../shared/moon';
import type { LAYOUT } from '../../shared/moon';
import { TAU } from '../../shared/physics';
import { TEX } from '../../shared/types';
import { STRIDE, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { stone } from '../shape/stone';
import { clamp } from '../../shared/maths/clamp';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';

/** A convex polyhedron's faces with the part over the plane n . p = h cut off and capped. */
const clip = (faces: Vec3[][], n: Vec3, h: number) => {
  const side = (p: Vec3) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - h;
  const cap: Vec3[] = [];
  const out = faces
    .map(f => {
      const kept: Vec3[] = [];
      f.forEach((p, i) => {
        const q = f[(i + 1) % f.length];
        const [a, b] = [side(p), side(q)];
        if (a <= 0) {
          kept.push(p);
        }
        if (a * b < 0) {
          const t = a / (a - b);
          const x: Vec3 = [
            p[0] + (q[0] - p[0]) * t,
            p[1] + (q[1] - p[1]) * t,
            p[2] + (q[2] - p[2]) * t,
          ];
          kept.push(x);
          // Each cut edge is in two faces: its point goes in the cap once.
          if (
            !cap.some(
              c => Math.abs(c[0] - x[0]) + Math.abs(c[1] - x[1]) + Math.abs(c[2] - x[2]) < 1e-9,
            )
          ) {
            cap.push(x);
          }
        }
      });
      return kept;
    })
    .filter(f => f.length > 2);
  if (cap.length > 2) {
    // Round the cut's middle, in the plane.
    const m = cap.reduce((a, p) => a.map((v, k) => v + p[k] / cap.length) as Vec3, [
      0, 0, 0,
    ] as Vec3);
    const u = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const w = cross(n, u);
    const ang = (p: Vec3) => {
      const d = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
      return Math.atan2(
        d[0] * w[0] + d[1] * w[1] + d[2] * w[2],
        d[0] * u[0] + d[1] * u[1] + d[2] * u[2],
      );
    };
    out.push(cap.sort((p, q) => ang(p) - ang(q)));
  }
  return out;
};
/** A cube of half side 1.2, the block a rock is cut from. */
const BLOCK: Vec3[][] = [0, 1, 2].flatMap(k =>
  [-1, 1].map(sg =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => {
      const p = [0, 0, 0];
      p[k] = 1.2 * sg;
      p[(k + 1) % 3] = 1.2 * a;
      p[(k + 2) % 3] = 1.2 * b;
      return p as Vec3;
    }),
  ),
);

/**
 * A boulder about `at`, radii (x, y, z), seed s: a block cut by a flat bed 0.35 of the height
 * under `at`, a top and three rings of planes at hashed bearings, tilts and distances, so flat facets
 * meet at sharp edges (with `fine`, three rings more: the rocks a player gets near); stretched along a hashed bearing; in basalt (TEX.ROCK) laid flat on each
 * facet, `shade` its light, each facet a hash lighter or darker and the ones facing down darker.
 */
export const rock = (
  o: number[],
  at: Vec3,
  [rx, ry, rz]: number[],
  s: number,
  shade: number,
  fine = true,
) => {
  const h = (i: number, k: number) => hash(i, k, s);
  let f = clip(BLOCK, [0, -1, 0], 0.35);
  const tilt = (y: number, t: number, d: number) => {
    const c = Math.sqrt(1 - y * y);
    f = clip(f, [c * Math.cos(t), y, c * Math.sin(t)], d);
  };
  tilt(0.92 + 0.08 * h(0, 1), TAU * h(0, 2), 0.72 + 0.15 * h(0, 3));
  // Three rings, low (leaning out over the bed), middle and high, each a turn of its own.
  for (const [n, y0, dy, d0, dd, t0] of [
    [7, -0.4, 0.2, 0.62, 0.2, 0],
    [8, -0.05, 0.25, 0.74, 0.18, 0.3],
    [6, 0.45, 0.3, 0.6, 0.2, 0.6],
    // With `fine`, as many again between them: chips off the edges the first cuts left.
    [fine ? 14 : 0, -0.22, 0.2, 0.78, 0.1, 0.5],
    [fine ? 12 : 0, 0.24, 0.2, 0.76, 0.1, 0.15],
    [fine ? 9 : 0, 0.66, 0.2, 0.74, 0.1, 0.4],
  ]) {
    for (let i = 0; i < n; i++) {
      const k = 10 * n + i;
      tilt(y0 + dy * h(k, 1), TAU * ((i + t0 + 0.45 * h(k, 2)) / n), d0 + dd * h(k, 3));
    }
  }
  // Longer one way than the other, turned to a hashed bearing.
  const [e, b] = [0.8 + 0.4 * hash(s, 1, 9), TAU * hash(s, 2, 9)];
  const [cb, sb] = [Math.cos(b), Math.sin(b)];
  const pt = ([x, y, z]: Vec3): Vec3 => {
    const [u, w] = [x * rx * e, z * rz * (2 - e)];
    return [at[0] + u * cb - w * sb, at[1] + y * ry, at[2] + u * sb + w * cb];
  };
  f.forEach((g, i) => {
    // Without a point a cut left (almost) on the one before it: no sliver triangles.
    const p = g
      .map(pt)
      .filter(
        (q, j, l) => Math.hypot(...q.map((v, k) => v - l[(j + l.length - 1) % l.length][k])) > 1e-5,
      );
    if (p.length < 3) {
      return;
    }
    const n = unit(
      cross(
        [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]],
        [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]],
      ),
    );
    // Outward, round from the rock's middle.
    if (n[0] * (p[0][0] - at[0]) + n[1] * (p[0][1] - at[1]) + n[2] * (p[0][2] - at[2]) < 0) {
      p.reverse();
      n.forEach((v, k) => (n[k] = -v));
    }
    // The basalt laid flat on the facet, in metres, shifted by the seed; each facet a shade of the rock's own.
    const t = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const q = cross(n, t);
    const w =
      0.85 * shade * (0.88 + 0.24 * h(i, 7)) * (0.8 + 0.2 * Math.sqrt(Math.max(n[1] + 1, 0) / 2));
    const vert = (a: Vec3) => [
      ...a,
      ...n,
      a[0] * t[0] + a[1] * t[1] + a[2] * t[2] + 7 * h(0, 5),
      a[0] * q[0] + a[1] * q[1] + a[2] * q[2] + 7 * h(0, 6),
      TEX.ROCK,
      w,
    ];
    for (let k = 1; k < p.length - 1; k++) {
      o.push(...vert(p[0]), ...vert(p[k]), ...vert(p[k + 1]));
    }
  });
};

/**
 * A boulder round a box shared/moon.ts collides with, or a loose stone (x0, y0, z0, x1, y1, z1 of
 * its first box, low on the ground g): a rounded solid from the box's middle, a third of the way
 * up, squarer from lod 2 (a pillar, a step: feet land on its top, which is the box's, never
 * higher) and round at lod 1 (a pebble), swollen and shrunk by a low noise on its sides only.
 * 720 triangles at lod 3, 180 at lod 2, 80 for a pebble of 1.4 m and more and 20 under, smooth.
 */
export const boulder = (
  o: number[],
  parts: number[][],
  g: number,
  s: number,
  lod: number,
  shade: number,
) => {
  const [x0, y0, z0, x1, y1, z1] = parts[0];
  const mid: Vec3 = [(x0 + x1) / 2, g + 0.3 * (y1 - g), (z0 + z1) / 2];
  // A pebble is an ellipsoid in its box; a pillar goes 8 % past its box's sides, its corners inside.
  const [a, c] = [(lod > 1 ? 0.54 : 0.5) * (x1 - x0), (lod > 1 ? 0.54 : 0.5) * (z1 - z0)];
  stone(
    o,
    lod > 2 ? 5 : lod > 1 ? 3 : x1 - x0 > 1.4 ? 2 : 1,
    u => {
      const b = u[1] > 0 ? y1 - mid[1] : mid[1] - y0;
      const q = [u[0] / a, u[1] / b, u[2] / c].map(v => v * v);
      const t =
        lod > 1
          ? 1 / Math.sqrt(Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]))
          : 1 / Math.sqrt(q[0] + q[1] + q[2]);
      const k = t * (0.93 + 0.14 * noise(1.3 * u[0] + s, 1.3 * u[2] + u[1], s));
      return [mid[0] + u[0] * k, Math.min(mid[1] + u[1] * t, y1), mid[2] + u[2] * k];
    },
    g,
    y1,
    s,
    shade,
  );
};

/**
 * One of the map's rocks, drawn from its own form (rockOf() in shared/moon.ts, which the map's
 * boxes are cut inside of): a sphere thrown onto it from its middle, smooth, 720 triangles from
 * 2.5 m of radius, 320 from 1.5 m and 180 under, less what is under the ground; its tone its own.
 */
export const crag = (
  o: number[],
  { at: [x, g, z], R, H, s }: (typeof LAYOUT.crags)[0],
  at: (x: number, z: number) => number,
) => {
  const { reach } = rockOf(s, R, H);
  const mid: Vec3 = [x, g + rockMid(H), z];
  stone(
    o,
    R < 1.5 ? 3 : R < 2.5 ? 4 : 5,
    u => {
      const d = reach(u);
      return [mid[0] + u[0] * d, mid[1] + u[1] * d, mid[2] + u[2] * d];
    },
    g,
    g + H,
    s,
    0.8 + 0.4 * hash(s, 5, 41),
    at,
  );
};

/** A stepping stone of the rille: a rock for its head, where feet land, and a coarser one under it for the shaft, down into the dark. */
export const pillar = (
  o: number[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  s: number,
) => {
  boulder(o, [[x0, y - 4, z0, x1, y, z1]], y - 3.4, s, 3, 0.9);
  boulder(o, [[x0 + 0.15, -17, z0 + 0.15, x1 - 0.15, y - 3, z1 - 0.15]], -15, s + 9, 2, 0.5);
};

/**
 * A rock shelf of a generated field (gen/moon/shelves.ts, the user 2026-12-18), round the box
 * x0, z0, x1, z1 shared/moon.ts collides with, from the ground `g` to its flat top `y`: a squared
 * stone from well under the ground (a pillar's shaft read as a mushroom's stalk under its head),
 * steep to a rounded top edge, in two layers, each a little wider at its foot, its sides swollen
 * and shrunk by two octaves of noise (straight sides read as a bare box), 640 triangles; its top
 * the box's, never higher, dusted with regolith to an irregular rim inside its flat part (dark on dark, a top a player
 * may stand on did not read).
 */
export const shelf = (
  o: number[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  g: number,
  s: number,
) => {
  /** A layer of rock round the box from `lo` to `hi`, its middle shifted by (dx, dz) and `wide` times as wide, lod 4 (320 triangles). */
  const layer = (lo: number, hi: number, dx: number, dz: number, wide: number, seed: number) => {
    const mid: Vec3 = [(x0 + x1) / 2 + dx, lo + 0.3 * (hi - lo), (z0 + z1) / 2 + dz];
    const [a, c] = [0.54 * wide * (x1 - x0), 0.54 * wide * (z1 - z0)];
    // Up 1.3 times past its top, cut flat there: a flat top to its rounded edge.
    const [up, down] = [1.3 * (hi - mid[1]), mid[1] - lo + 0.6 * (hi - lo)];
    stone(
      o,
      4,
      u => {
        // Squared across (power 3), squarer up (power 6): steep sides under a rounded top edge.
        const [h, v, w] = [u[0] / a, u[1] / (u[1] > 0 ? up : down), u[2] / c].map(Math.abs);
        const [A, B] = [h * h * h + w * w * w, v * v * v * v * v * v];
        // A T + B T^2 = 1, T the cube of the reach.
        const T = B < 1e-12 ? 1 / A : (Math.sqrt(A * A + 4 * B) - A) / (2 * B);
        const t = Math.cbrt(T);
        const py = mid[1] + u[1] * t;
        // Wider by a tenth at its foot than at its top.
        const taper = 1 + 0.1 * clamp((hi - py) / Math.max(hi - lo, 1));
        const k =
          t *
          taper *
          (0.84 +
            0.22 * noise(1.1 * u[0] + seed, 1.1 * u[2] + 0.6 * u[1], seed) +
            0.12 * noise(3.1 * u[0] - seed, 3.1 * u[2] + 2.3 * u[1], seed + 3));
        return [mid[0] + u[0] * k, Math.min(py, hi), mid[2] + u[2] * k];
      },
      lo,
      hi,
      seed,
      0.9,
    );
  };
  // The body from the ground, then the top layer over it, shifted a hash and a little wider: the
  // seam between them a ledge of lunar rock in layers. Its top is the box's.
  const seam = y - Math.min(1.3, 0.45 * (y - g));
  layer(g, seam, 0, 0, 1, s);
  const from = o.length;
  const [dx, dz] = [0.5 * hash(s, 1, 77) - 0.25, 0.5 * hash(s, 2, 77) - 0.25];
  layer(seam - 0.4, y, dx, dz, 1.04, s + 17);
  // The dust on the top: a fan of regolith 2 cm over its flat part, as the stone drew it (its
  // farthest flat point on each of N bearings), 0.15 to 0.5 m in from there by a hashed bite.
  const N = 20;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const reach = new Array<number>(N).fill(0);
  for (let i = from; i < o.length; i += STRIDE) {
    if (o[i + 1] >= y - 1e-4) {
      const [dx, dz] = [o[i] - cx, o[i + 2] - cz];
      const b = Math.round((Math.atan2(dz, dx) / TAU) * N + N) % N;
      reach[b] = Math.max(reach[b], Math.hypot(dx, dz));
    }
  }
  const rim = reach.map((r0, i) => {
    const q = (TAU * i) / N;
    const r = Math.min(
      r0 || Infinity,
      reach[(i + 1) % N] || Infinity,
      reach[(i + N - 1) % N] || Infinity,
    );
    const m = Math.max((Number.isFinite(r) ? r : 0.5) - 0.15 - 0.35 * hash(i, 3, s), 0.2);
    return [cx + Math.cos(q) * m, y + 0.02, cz + Math.sin(q) * m];
  });
  const vert = (p: number[]) => [...p, 0, 1, 0, p[0], p[2], TEX.STONE, 0.92];
  for (let i = 0; i < N; i++) {
    o.push(...vert([cx, y + 0.02, cz]), ...vert(rim[i]), ...vert(rim[(i + 1) % N]));
  }
};
