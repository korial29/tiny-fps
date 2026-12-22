// The greenery of the open maps' planters, drawn only: hedges of overlapping tufts and small trees.
// Flat-coloured round shapes, as the parks' trees (city/skyline.ts).
import { hash } from '../../../shared/maths/hash';
import type { Clump } from '../../../shared/gen/open/types';
import type { Vec3 } from '../../mesh';
import { dress, place, segment, smooth } from '../../mesh';
import type { Out } from '../parts';
import { BARK, GREENS, TREE, TUFT } from './data';

const UP: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];
const ball = (sides: number) =>
  dress(
    smooth(
      [
        [0, -1],
        [0.8, -0.6],
        [1, 0.1],
        [0.65, 0.75],
        [0, 1],
      ],
      sides,
    ),
    [1, 1, 1],
  );
const TUFT_BALL = ball(6);
const LEAVES = ball(8);
const TRUNK = dress(
  smooth(
    [
      [1.25, 0],
      [0.8, 0.5],
      [0.6, 1],
    ],
    6,
  ),
  BARK,
);
/** The ball stood up: its profile's axis (forward) along y. */
const STOOD: Vec3[] = [
  [1, 0, 0],
  [0, 0, 1],
  [0, 1, 0],
];

/** A hedge over the footprint x0, z0 to x1, z1 from y0 to y1: rows of tufts, each its own size and green. */
export const hedge = (out: Out, [x0, z0, x1, z1]: readonly number[], y0: number, y1: number) => {
  const r = Math.min(0.75, Math.min(x1 - x0, z1 - z0) / 2);
  const n = (a: number, b: number) => Math.max(1, Math.round((b - a - 2 * r) / TUFT.STEP) + 1);
  const [nx, nz] = [n(x0, x1), n(z0, z1)];
  const at = (a: number, b: number, i: number, m: number) =>
    m === 1 ? (a + b) / 2 : a + r + ((b - a - 2 * r) * i) / (m - 1);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      // The inside of a wide one is under the outer tufts: every other one there.
      const inner = i > 0 && j > 0 && i < nx - 1 && j < nz - 1;
      if (inner && (i + j) % 2) {
        continue;
      }
      const [x, z] = [at(x0, x1, i, nx), at(z0, z1, j, nz)];
      const h = (k: number) => hash(Math.round(x * 10), Math.round(z * 10), 71 + k);
      const half = (y1 - y0) / 2;
      const k = r * TUFT.R * (0.92 + h(0) * 0.2);
      const mid: Vec3 = [
        x + (h(1) - 0.5) * 0.14,
        y0 + half * (0.95 + h(2) * 0.12),
        z + (h(3) - 0.5) * 0.14,
      ];
      place(
        out,
        TUFT_BALL,
        mid,
        STOOD,
        [0, 0, 0],
        [k, k, half * 1.12],
        GREENS[Math.floor(h(4) * 3)],
      );
    }
  }
};

/** A tree at `foot`: a trunk, two boughs and a crown of five balls of leaves. */
const tree = (out: Out, foot: Vec3, tall: number, seed: number) => {
  const h = (k: number) => hash(Math.round(foot[0] * 10), Math.round(foot[2] * 10), seed + k);
  const fork = tall * 0.5;
  const lean = (k: number) => (h(k) - 0.5) * 0.5;
  const top: Vec3 = [foot[0] + lean(0), foot[1] + fork, foot[2] + lean(1)];
  segment(out, TRUNK, foot, top, UP[0], 1, 0.13);
  const green = GREENS[Math.floor(h(2) * 3)];
  const crown = tall * 0.24;
  for (let i = 0; i < 4; i++) {
    const t = i * 1.6 + h(3) * 6;
    const at: Vec3 = [
      top[0] + Math.cos(t) * crown * 0.85,
      top[1] + crown * (0.35 + 0.5 * h(4 + i)),
      top[2] + Math.sin(t) * crown * 0.85,
    ];
    segment(out, TRUNK, top, at, UP[0], 1, 0.06);
    place(
      out,
      LEAVES,
      at,
      STOOD,
      [0, 0, 0],
      [crown * 0.95, crown * 0.95, crown * 0.75],
      green.map(v => v * (0.9 + 0.2 * h(8 + i))),
    );
  }
  place(
    out,
    LEAVES,
    [top[0], top[1] + crown * 1.3, top[2]],
    STOOD,
    [0, 0, 0],
    [crown * 1.1, crown * 1.1, crown * 0.9],
    green.map(v => v * 1.12),
  );
};

/** A grove's trees over its hedge, or a hedge's planter: the greenery of a clump on the floor at `y`. */
export const greens = (out: Out, { k, q: [x0, z0, x1, z1] }: Clump, y: number) => {
  if (k === 'hedge') {
    hedge(out, [x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25], y + 0.62, y + 1.3);
  } else if (k === 'grove') {
    hedge(out, [x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5], y + 0.8, y + 2.2);
    const spots = [
      [0.28, 0.3],
      [0.72, 0.36],
      [0.45, 0.74],
    ];
    for (const [i, [u, v]] of spots.entries()) {
      const at: Vec3 = [x0 + (x1 - x0) * u, y + 0.8, z0 + (z1 - z0) * v];
      const s = hash(Math.round(x0), Math.round(z0), 90 + i);
      tree(out, at, TREE.LOW + s * (TREE.HIGH - TREE.LOW), 100 + 20 * i);
    }
  }
};
