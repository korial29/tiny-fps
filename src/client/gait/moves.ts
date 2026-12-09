import { SWIM_SPEED } from '../../shared/constants/core';
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Quat } from '../rig';
import type { Seat } from './types';
import { TAU, X, Z, clamp, ease } from './maths';
import { MOVE, MOVES, STROKE } from './data/moves';
import type { GAITS } from './data/moves';
export { SPEEDS, GAITS, MOVE, SIT, MOVES, SWIM_PITCH, FALLS, THROW } from './data/moves';

export type Key = keyof typeof GAITS;

/** Strokes per second at a speed (m/s): never still, a treading water's slow one up to one every 1.2 s. */
export const strokeRate = (v: number): number => 0.4 + 0.45 * clamp(v / SWIM_SPEED);

/** How much of the full stroke a speed gets (the rest is treading water): all of it from 2/3 of the top speed. */
export const strokeShare = (v: number): number => clamp((v / SWIM_SPEED) * 1.5);

/**
 * Fills `row` with the swimmer's pose at phase `u` (0 to 1): the stroke, `m` of the way from a
 * treading water (arms sculling in turn, the legs fluttering, the body bobbing) to it.
 */
export const stroke = (row: number[], u: number, m: number): number[] => {
  const n = STROKE.length;
  const x = u * n;
  const i = Math.floor(x) % n;
  const t = x - Math.floor(x);
  const [k0, k1, k2, k3] = [-1, 0, 1, 2].map(d => STROKE[(i + d + n) % n]);
  const sin = (f: number, o = 0) => Math.sin(TAU * (u * f + o));
  const tread = [
    0.1 + 0.04 * sin(1),
    0.2,
    0.05 * sin(1, 0.25),
    0.25 + 0.2 * sin(2),
    0.6 + 0.3 * sin(2, 0.1),
    0.25 + 0.2 * sin(2, 0.5),
    0.6 + 0.3 * sin(2, 0.6),
    2.4 + 0.3 * sin(1),
    1.2 + 0.4 * sin(1, 0.2),
    2.4 + 0.3 * sin(1, 0.5),
    1.2 + 0.4 * sin(1, 0.7),
    0.5 + 0.2 * sin(1, 0.1),
    0,
    0,
  ];
  for (let j = 0; j < row.length; j++) {
    const full =
      0.5 *
      (2 * k1[j] +
        (k2[j] - k0[j]) * t +
        (2 * k0[j] - 5 * k1[j] + 4 * k2[j] - k3[j]) * t * t +
        (3 * k1[j] - k0[j] - 3 * k2[j] + k3[j]) * t * t * t);
    // The body rolls a little with the stroke and rides up and down on it.
    row[j] = tread[j] + (full - tread[j]) * m;
  }
  row[0] += 0.03 * Math.sin(TAU * u * 2);
  row[2] += 0.05 * m * Math.sin(TAU * u);
  return row;
};
// A wall on the left is the wall on the right seen in a mirror.
const m = MOVES[MOVE.WALL_R];
MOVES[MOVE.WALL_L] = [
  m[0],
  m[1],
  -m[2],
  m[5],
  m[6],
  m[3],
  m[4],
  m[9],
  m[10],
  m[7],
  m[8],
  m[11],
  m[12],
  -m[13],
];

/** What a move poses: the pelvis, the spine, the arms and the legs, and nothing of the head. */
export const FK = [
  J.PELVIS,
  J.SPINE,
  J.CHEST,
  J.ARM_L,
  J.FOREARM_L,
  J.ARM_R,
  J.FOREARM_R,
  J.THIGH_L,
  J.SHIN_L,
  J.FOOT_L,
  J.TOE_L,
  J.THIGH_R,
  J.SHIN_R,
  J.FOOT_R,
  J.TOE_R,
];
/** The share of a row's lean forward the pelvis takes (fk()); the spine and the chest the rest. */
export const PELVIS_LEAN = 0.3;

export const fk = (c: number[]): Quat[] => {
  const q: Quat[] = [];
  const [lean, roll_, abd] = [c[1], c[2], c[11]];
  q[J.PELVIS] = mul(axis(Z, roll_ * 0.4), axis(X, -PELVIS_LEAN * lean));
  q[J.SPINE] = mul(axis(Z, roll_ * 0.3), axis(X, -0.35 * lean));
  q[J.CHEST] = q[J.SPINE];
  q[J.ARM_L] = mul(axis(Z, -abd), axis(X, c[7]));
  q[J.FOREARM_L] = axis(X, c[8]);
  q[J.ARM_R] = mul(axis(Z, abd), axis(X, c[9]));
  q[J.FOREARM_R] = axis(X, c[10]);
  [J.THIGH_L, J.THIGH_R].forEach((j, i) => {
    q[j] = axis(X, c[3 + 2 * i] + PELVIS_LEAN * lean);
    q[j + 1] = axis(X, -c[4 + 2 * i]);
    q[j + 2] = axis(X, -0.35);
    q[j + 3] = IDENT;
  });
  return q;
};
export const IDENT: Quat = [0, 0, 0, 1];

/** The keys K at the time t, eased from one to the next. */
export const keyed = (K: number[][], t: number): number[] => {
  let i = 1;
  while (i < K.length - 1 && K[i][0] < t) {
    i++;
  }
  const [a, b] = [K[i - 1], K[i]];
  return a.map((v, j) => v + (b[j] - v) * ease((t - a[0]) / (b[0] - a[0])));
};

/** The rover's lean in the frame of its yaw, `k` of the way: the nose up by its pitch, the right side down by its roll (basis() in mesh.ts). */
export const tipped = (s: Seat, k: number): Quat =>
  slerp(IDENT, mul(axis(X, s.pitch), axis(Z, -s.roll)), k);
