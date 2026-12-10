// The xenomorph's deltoids grown out of its skin (GRAFT in data/deltoid.ts): run by retarget()
// (skin/pose.ts) on its own rest mesh, where the balls and the skin under them finally meet.
import { JOINT as J } from '../rig';
import { SWING_L, SWING_R } from '../skin/lofts';
import { GRAFT, GRAFT_NEAR } from './data/deltoid';

/** Which of a skin's vertices are the lofts' (below `skin`) and which the balls' ([first, end) each). */
export interface Grafts {
  skin: number;
  balls: number[][];
}

/**
 * The balls and the skin of the rest mesh `v` (six floats a vertex, its normals made) joined as a
 * smooth union: each point within GRAFT[0] (k) of the other surface, `d` off it, goes out along its
 * own normal by (k − d)² / 4k, so the two swell into a fillet where they cross instead of a crease.
 */
export const graft = (
  v: Float32Array,
  j: ArrayLike<number>,
  w: ArrayLike<number>,
  { skin, balls }: Grafts,
) => {
  const [k] = GRAFT;
  const moves: [number, number][] = [];
  for (const [a, b] of balls) {
    const ball = range(a, b);
    // The skin's points within reach of the ball's box: a few hundred of the thousands.
    const lo = [0, 1, 2].map(r => Math.min(...ball.map(i => v[i * 6 + r])) - k);
    const hi = [0, 1, 2].map(r => Math.max(...ball.map(i => v[i * 6 + r])) + k);
    const near = range(0, skin).filter(
      i => !armed(j, w, i) && [0, 1, 2].every(r => v[i * 6 + r] >= lo[r] && v[i * 6 + r] <= hi[r]),
    );
    if (near.length < GRAFT_NEAR) {
      continue;
    }
    // Each point's side of the other surface first: those under it are hidden, and the other's
    // points measure themselves only from its points in the open (the arm's loft inside the ball
    // swelled all of it).
    const [db, ds] = [ball.map(i => off(v, i, near)), near.map(i => off(v, i, ball))];
    const [openB, openS] = [ball.filter((_, h) => db[h] > 0), near.filter((_, h) => ds[h] > 0)];
    for (const [from, d0, to] of [
      [ball, db, openS],
      [near, ds, openB],
    ] as [number[], number[], number[]][]) {
      from.forEach((i, h) => {
        const d = d0[h] > 0 && to.length >= GRAFT_NEAR ? gap(v, i, to) : d0[h];
        if (Math.abs(d) < k) {
          moves.push([i, (k - Math.abs(d)) ** 2 / (4 * k)]);
        }
      });
    }
  }
  // All measured on the surfaces as they were, then moved.
  for (const [i, h] of moves) {
    for (let r = 0; r < 3; r++) {
      v[i * 6 + r] += v[i * 6 + 3 + r] * h;
    }
  }
};

/** How far point `i` of `v` is off the surface of the points `to`, the plane of its nearest ones (negative: under it). */
const off = (v: Float32Array, i: number, to: number[]) => {
  const p = [v[i * 6], v[i * 6 + 1], v[i * 6 + 2]];
  const by = to
    .map(j => [Math.hypot(v[j * 6] - p[0], v[j * 6 + 1] - p[1], v[j * 6 + 2] - p[2]), j])
    .sort((x, y) => x[0] - y[0])
    .slice(0, GRAFT_NEAR);
  // The surface there: its points' and normals' means, the nearer weighing more.
  const [s, n] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  let sum = 0;
  for (const [e, j] of by) {
    const f = 1 / (e + 1e-3);
    sum += f;
    for (let r = 0; r < 3; r++) {
      s[r] += f * v[j * 6 + r];
      n[r] += f * v[j * 6 + 3 + r];
    }
  }
  const l = Math.hypot(...n) || 1;
  return [0, 1, 2].reduce((t, r) => t + (p[r] - s[r] / sum) * (n[r] / l), 0);
};

/**
 * How far point `i` of `v` is from the nearest of the points `to`: away from the crossing the
 * other's plane runs on past its last point in the open, and measured from it a far point read near.
 */
const gap = (v: Float32Array, i: number, to: number[]) =>
  Math.min(
    ...to.map(j =>
      Math.hypot(v[j * 6] - v[i * 6], v[j * 6 + 1] - v[i * 6 + 1], v[j * 6 + 2] - v[i * 6 + 2]),
    ),
  );

/** Whether vertex `i` hangs from an arm more than from the trunk. */
const armed = (j: ArrayLike<number>, w: ArrayLike<number>, i: number) =>
  +ARMS.includes(j[2 * i]) * (1 - w[i]) + +ARMS.includes(j[2 * i + 1]) * w[i] > 0.5;
const ARMS: number[] = [J.ARM_L, J.ARM_R, SWING_L, SWING_R];

const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
