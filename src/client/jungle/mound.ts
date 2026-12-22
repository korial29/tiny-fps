// A fern on the sand as a block of leaves (docs/BEACH.md, the user, 2026-11-30): what covers the
// sand far off, where a block reads as a mass of leaves and hides it with one layer of pixels.
// Drawn with the plants' far shapes only (Decor.grassFar): near the eye the fronds are the cover,
// and a block there showed as a block.
import { hash } from '../../shared/maths/hash';
import { LEAF, MASS } from '../foliage/layers';
import { FROND } from './data';

/**
 * A fern's block at (x, y, z), seed s, `k` its size (1 a fern's): to the knee, wider at its foot
 * than at its top, each corner shaken, flat facets, dark at its foot; and a leaf out of its
 * corners and its top's edges, so its outline is leaves. Its vertices go where a runner sees it:
 * (fx, fz) is the way to him, the sides and the leaves that face away are left out ([0, 0]: none).
 * `bare`: the block alone, no leaf.
 */
export const mound = (
  o: number[],
  x: number,
  y: number,
  z: number,
  s: number,
  [fx, fz]: number[],
  k = 1,
  bare = false,
) => {
  /** How much the point (px, pz) of it faces the runner, -1 to 1. */
  const facing = (px: number, pz: number) =>
    ((px - x) * fx + (pz - z) * fz) / (Math.hypot(px - x, pz - z) || 1);
  const h = (n: number) => hash(s, n, 83);
  const [wide, tall, turn] = [(0.95 + 0.3 * h(0)) * k, (0.55 + 0.25 * h(1)) * k, 1.6 * h(2)];
  /** Its foot's corners, then its top's, round it. */
  const p: number[][] = [];
  for (let j = 0; j < 8; j++) {
    const a = turn + (Math.PI / 2) * (j % 4) + 0.5 * (h(10 + j) - 0.5);
    const r = (j < 4 ? wide : 0.6 * wide) * (0.8 + 0.4 * h(20 + j));
    p.push([
      x + r * Math.cos(a),
      j < 4 ? y - 0.15 : y + tall * (0.8 + 0.4 * h(30 + j)),
      z + r * Math.sin(a),
    ]);
  }
  const [r, g, b] = FROND[1];
  const face = (a: number, c: number, d: number, shade: number) => {
    const [A, C, D] = [p[a], p[c], p[d]];
    const [ux, uy, uz] = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const [vx, vy, vz] = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    // Out of the block, and leaning up as the fronds' normals do: lit from above.
    const out = nx * (A[0] + C[0] + D[0] - 3 * x) + nz * (A[2] + C[2] + D[2] - 3 * z) + ny;
    const l = (out < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
    [nx, ny, nz] = [nx * l, ny * l + 0.5, nz * l];
    const m = 1 / Math.hypot(nx, ny, nz);
    for (const q of [a, c, d]) {
      // Its foot stands in its own shade.
      const t = shade * (q < 4 ? 0.7 : 1);
      o.push(p[q][0], p[q][1], p[q][2], nx * m, ny * m, nz * m, r * t, g * t, MASS, b * t);
    }
  };
  // Its top, then its four sides, each a shade of its own.
  face(4, 5, 6, 0.7);
  face(4, 6, 7, 0.64);
  for (let j = 0; j < 4; j++) {
    const n = (j + 1) % 4;
    const shade = 0.45 + 0.13 * h(40 + j);
    // No side the runner cannot see.
    if (facing((p[j][0] + p[n][0]) / 2, (p[j][2] + p[n][2]) / 2) < -0.35) {
      continue;
    }
    face(j, n, 4 + n, shade);
    face(j, 4 + n, 4 + j, shade * 0.94);
  }
  // Its leaves, a triangle each: out of the foot's corners low, of the top's higher, of the top's
  // edges highest. None on a `bare` block, a stand-in seen from so far that a leaf would flicker.
  for (let j = 0; j < (bare ? 0 : 12); j++) {
    const n = 4 + ((j + 1) % 4);
    const A = j < 8 ? p[j] : p[j - 4].map((v, i) => (v + p[n][i]) / 2);
    // On the side the runner sees: none behind.
    if (facing(A[0], A[2]) < -0.1) {
      continue;
    }
    const a = Math.atan2(A[2] - z, A[0] - x) + 0.8 * (h(50 + j) - 0.5);
    const [e, len] = [[0.45, 0.75, 1.1][j >> 2] + 0.3 * (h(62 + j) - 0.5), 0.85 + 0.45 * h(74 + j)];
    const [dx, dz, w] = [Math.cos(a), Math.sin(a), 0.3 + 0.1 * h(86 + j)];
    const tip = [
      A[0] + dx * len * Math.cos(e),
      A[1] + len * Math.sin(e),
      A[2] + dz * len * Math.cos(e),
    ];
    const m = 1 / Math.hypot(0.5, 1);
    const tone = 0.8 + 0.3 * h(98 + j);
    for (const [q, t] of [
      [[A[0] + dz * w, A[1], A[2] - dx * w], 0.55],
      [[A[0] - dz * w, A[1], A[2] + dx * w], 0.55],
      [tip, 1],
    ] as [number[], number][]) {
      const c = t * tone;
      o.push(q[0], q[1], q[2], dx * 0.5 * m, m, dz * 0.5 * m, r * c, g * c, LEAF, b * c);
    }
  }
};
