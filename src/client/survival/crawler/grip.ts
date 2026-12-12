// The crawler latched on a head (the user, 2026-12-12): it slams onto the face, its legs open, then
// wraps them round the head and squeezes, for the lock's 2 s. Its body lies curved over the whole
// face, brow to chin and cheek to cheek, its belly on the skin; its legs, bent at the knee and the
// ankle, hold the head all round, the tips meeting behind it. Seen by others on the victim's head
// as the rig posed it; seen by the victim himself, before his own eyes, filling his view. A zombie
// carries one so, breathing.
import { GLORY_TICKS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { STRIDE, capsule, dress, segment, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import { room } from '../../verts';
import type { Out } from '../../verts';
import {
  BELLY_DETAIL,
  BELLY_H,
  BELLY_MID,
  BELLY_W,
  BLACK,
  DOME,
  FACE_EYE,
  GRIP_BEAT,
  GRIP_CLOSE,
  GRIP_FROM,
  GRIP_LAG,
  GRIP_OVER,
  GRIP_SLAM,
  GRIP_SQUEEZE,
  GRIP_THROB,
  HEAD_R,
  LEGS,
  LEG_ANKLE,
  LEG_KNEE,
  LEG_LIFT,
  LEG_R,
  OPEN_LIFT,
  OPEN_REACH,
  OWN_AHEAD,
  OWN_K,
  OWN_KZ,
  OWN_SPREAD,
  PROFILE,
  RIDE_BEAT,
  RIDE_K,
  SINK,
  TIP_R,
} from './data';

/** The head a crawler holds: where the eyes are, where they look (yaw zero faces -z, pitch up). */
export interface Head {
  eye: Vec3;
  yaw: number;
  pitch: number;
  /** The victim's own eyes: the camera itself, not his face seen by another. */
  own: boolean;
  /** The head joint as the rig posed it (place and turn), when the body is drawn: its face is there. */
  joint?: [Vec3, Quat];
  /** What the head wears, larger than the man's skin (HELMET_FIT, HUNTER_FIT): [across, up, deep, lift]. */
  fit?: readonly number[];
}

/** The latch's progress, 0 at the grip to 1 at the kill, from the crawler's `lock` ticks left. */
export const gripOf = (lock: number): number => Math.min(1, Math.max(0, 1 - lock / GLORY_TICKS));

const LOCK_S = GLORY_TICKS / TICK_HZ;
/** The unit ball the body is laid from, by level of detail (BELLY_DETAIL), made once. */
const balls: number[][] = [];
const ballOf = (lod: number) => {
  const [sides, rings] = BELLY_DETAIL[lod];
  return (balls[lod] ??= dress(capsule(0, [1], sides, [rings, rings]), [1, 1, 1]));
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 to 1, past 1 by a little and back (an ease out with an overshoot of GRIP_OVER's). */
const settle = (u: number) => 1 + (GRIP_OVER + 1) * (u - 1) ** 3 + GRIP_OVER * (u - 1) ** 2;

/** The head's frame, set by grip(): world = O + K (X x + Y y + Z z) for a point of the head's frame. */
const [O, X, Y, Z]: Vec3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
let [K, KY, KZ] = [1, 1, 1];
const frame = (head: Head) => {
  if (head.joint && !head.own) {
    const [at, q] = head.joint;
    const [kx, ky, kz, lift] = head.fit ?? [1, 1, 1, 0];
    X.splice(0, 3, ...turn(q, [1, 0, 0]));
    Y.splice(0, 3, ...turn(q, [0, 1, 0]));
    Z.splice(0, 3, ...turn(q, [0, 0, 1]));
    O.splice(0, 3, ...[0, 1, 2].map(i => at[i] + Y[i] * lift));
    [K, KY, KZ] = [kx, ky, kz];
    return;
  }
  // No rig: the eyes and the look. In his own eyes, larger and further out past the near plane.
  const [sy, cy, sp, cp] = [
    Math.sin(head.yaw),
    Math.cos(head.yaw),
    Math.sin(head.pitch),
    Math.cos(head.pitch),
  ];
  X.splice(0, 3, cy, 0, -sy);
  Y.splice(0, 3, sy * sp, cp, cy * sp);
  Z.splice(0, 3, sy * cp, -sp, cy * cp);
  const [k, kz, ahead] = head.own ? [OWN_K, OWN_KZ, OWN_AHEAD] : [1, 1, 0];
  [K, KY, KZ] = [k, k, kz];
  for (let i = 0; i < 3; i++) {
    O[i] =
      head.eye[i] -
      Z[i] * ahead -
      k * (X[i] * FACE_EYE[0] + Y[i] * FACE_EYE[1]) -
      kz * Z[i] * FACE_EYE[2];
  }
};
const world = (p: Vec3): Vec3 =>
  [0, 1, 2].map(i => O[i] + K * X[i] * p[0] + KY * Y[i] * p[1] + KZ * Z[i] * p[2]) as Vec3;

/** The skin at `a` radians round from ahead (positive to his right) and the height `y`: PROFILE's rows, an ellipse round each. */
const bare = (a: number, y: number): Vec3 => {
  let i = 1;
  while (i < PROFILE.length - 1 && PROFILE[i][0] < y) {
    i++;
  }
  const [p, q] = [PROFILE[i - 1], PROFILE[i]];
  const k = clamp((y - p[0]) / (q[0] - p[0]));
  const [w, ahead, behind] = [1, 2, 3].map(j => p[j] + (q[j] - p[j]) * k);
  const c = Math.cos(a);
  return [w * Math.sin(a), Math.min(y, q[0]), -c * (c > 0 ? ahead : behind)];
};
const EPS = 0.004;
/**
 * The point `lift` off the skin at [a, y] (bare()) and `out` metres further ahead; writes into `n`
 * the skin's outward normal there, into `ea` and `ey` its slopes round and up.
 */
const surf = (
  a: number,
  y: number,
  lift: number,
  out: number,
  n: Vec3,
  ea?: Vec3,
  ey?: Vec3,
): Vec3 => {
  const p = bare(a, y);
  const [a0, a1, y0, y1] = [bare(a - EPS, y), bare(a + EPS, y), bare(a, y - EPS), bare(a, y + EPS)];
  const ta = [0, 1, 2].map(i => a1[i] - a0[i]);
  const ty = [0, 1, 2].map(i => y1[i] - y0[i]);
  const m = [
    ty[1] * ta[2] - ty[2] * ta[1],
    ty[2] * ta[0] - ty[0] * ta[2],
    ty[0] * ta[1] - ty[1] * ta[0],
  ];
  const l = Math.hypot(...m) || 1;
  const sign = m[0] * p[0] + m[2] * p[2] + m[1] * (p[1] - FACE_MID) < 0 ? -1 : 1;
  for (let i = 0; i < 3; i++) {
    n[i] = (sign * m[i]) / l;
  }
  if (ea && ey) {
    const [la, ly] = [Math.hypot(...ta) || 1, Math.hypot(...ty) || 1];
    for (let i = 0; i < 3; i++) {
      [ea[i], ey[i]] = [ta[i] / la, ty[i] / ly];
    }
  }
  return [0, 1, 2].map(i => p[i] + n[i] * lift - (i === 2 ? out : 0)) as Vec3;
};

const [N, EA, EY]: Vec3[] = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];
/** The height the normals turn out from (bare()'s middle). */
const FACE_MID = 0.05;

/**
 * Draws the crawler latched on `head`, `t` of the way through the latch (gripOf()), at `lod` 0 to
 * 2, `now` seconds; `ride`, settled on a zombie's head, breathing.
 */
export const grip = (
  v: Out,
  lod: number,
  head: Head,
  t: number,
  now: number,
  ride = false,
): void => {
  frame(head);
  const s = ride ? LOCK_S : t * LOCK_S;
  // The slam: from GRIP_FROM out, onto the face.
  const ease = 1 - (1 - clamp(s / GRIP_SLAM)) ** 3;
  const out = GRIP_FROM * (1 - ease);
  // Then the squeeze, beat after beat, from once the legs closed; a zombie's rider breathing.
  const held = clamp((s - GRIP_SLAM - GRIP_CLOSE) / 0.3);
  const beat = (k: number) =>
    ride
      ? RIDE_K * (0.5 - 0.5 * Math.cos(2 * Math.PI * RIDE_BEAT * now - k * 0.6))
      : held *
        (0.5 - 0.5 * Math.cos(2 * Math.PI * GRIP_BEAT * (s - GRIP_SLAM - GRIP_CLOSE) - k * 0.6));
  // The body: the kit's ball laid round the face, its belly on the skin, its back a dome.
  const dome = DOME * (1 + GRIP_THROB * beat(0)) * (0.6 + 0.4 * ease);
  const from = v.length;
  const ball = ballOf(head.own ? BELLY_DETAIL.length - 1 : lod);
  const a = room(v, ball.length);
  let at = from;
  for (let i = 0; i < ball.length; i += STRIDE) {
    const [x, y, z, m, n, w] = [
      ball[i],
      ball[i + 1],
      ball[i + 2],
      ball[i + 3],
      ball[i + 4],
      ball[i + 5],
    ];
    // Its back ahead (-z), its belly against the face.
    const up = -z;
    const p = world(
      surf(x * BELLY_W, BELLY_MID + y * BELLY_H, up > 0 ? dome * up : -SINK, out, N, EA, EY),
    );
    // The back's slope round the face and up it, its belly facing in.
    const [ka, kb] = [dome / (BELLY_W * 0.09), dome / BELLY_H];
    const loc =
      up > 0
        ? [0, 1, 2].map(j => EA[j] * m * ka + EY[j] * n * kb - N[j] * w)
        : [-N[0], -N[1], -N[2]];
    const l = Math.hypot(...loc) || 1;
    a[at++] = p[0];
    a[at++] = p[1];
    a[at++] = p[2];
    for (let j = 0; j < 3; j++) {
      a[at++] = (X[j] * loc[0] + Y[j] * loc[1] + Z[j] * loc[2]) / l;
    }
    a[at++] = ball[i + 6] * BLACK[0];
    a[at++] = ball[i + 7] * BLACK[1];
    a[at++] = ball[i + 8];
    a[at++] = ball[i + 9] * BLACK[2];
  }
  v.length = at;
  // Its head, low and flat on the brow over the body.
  const hd = world(surf(0, BELLY_MID + BELLY_H - 0.01, dome * 0.6, out, N));
  const tip = world(surf(0, BELLY_MID + BELLY_H + 0.035, 0.006, out, N));
  segment(v, solid(lod, 1, [HEAD_R, HEAD_R * 0.5]), hd, tip, X, 1, [0.6 * K, 0.35 * K], BLACK);
  // The legs: open at the slam, then closing round the head, the front pair first, overshooting;
  // squeezing with each beat, further round and their knees higher.
  // Thin: a level coarser than the body.
  const thin = Math.max(0, lod - 1);
  const legs = [
    solid(thin, 1, [LEG_R, LEG_R * 0.8]),
    solid(thin, 1, [LEG_R * 0.8, LEG_R * 0.6]),
    solid(thin, 1, [LEG_R * 0.6, TIP_R]),
  ];
  // In his own eyes they stand further out, round the view's edges (OWN_SPREAD).
  const spread = head.own ? OWN_SPREAD : 0;
  for (let k = 0; k < 8; k++) {
    const [pair, x] = [k >> 1, k & 1 ? -1 : 1];
    const [a0, b0, a1, b1] = LEGS[pair];
    const w = ride
      ? 1
      : s < GRIP_SLAM
        ? 0
        : settle(clamp((s - GRIP_SLAM - GRIP_LAG * pair) / GRIP_CLOSE));
    const q = beat(pair + 1);
    const reach = OPEN_REACH + (1 - OPEN_REACH) * w + GRIP_SQUEEZE * q;
    const open = Math.max(0, 1 - w);
    const joints = [0, LEG_KNEE, LEG_ANKLE, 1].map((f, j) => {
      const g = f * reach;
      const lift =
        LEG_LIFT[j] +
        open * OPEN_LIFT * f * (j === 3 ? 0.7 : 1) +
        (j === 1 ? 0.012 * q : 0) +
        spread * Math.min(1, 2 * f);
      return world(
        surf(x * (a0 + (a1 - a0) * g), b0 + (b1 - b0) * g, lift + (j ? 0 : dome * 0.3), out, N),
      );
    });
    for (let j = 0; j < 3; j++) {
      segment(v, legs[j], joints[j], joints[j + 1], X, 1, K, BLACK);
    }
  }
};
