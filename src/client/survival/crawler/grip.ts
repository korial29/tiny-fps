// The crawler latched on a head (the user, 2026-12-12): it slams onto the face, its legs open, then
// wraps them round the head and squeezes, for the lock's 2 s. The Husk's segments lie down the
// face, mouth at the chin and the last over the brow, their wet bellies on the skin under their
// ribbed plates; its hooked legs hold the head all round to the nape; its tail lies over the crown
// and down the back of the skull. Seen by others on the victim's head as the rig posed it; seen by
// the victim himself, before his own eyes, filling his view. A zombie carries one so, breathing.
import { GLORY_TICKS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { MOTTLED, STRIDE, capsule, dress } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import { room } from '../../verts';
import type { Out } from '../../verts';
import {
  BARE_FIT,
  BELLY_DETAIL,
  FACE_EYE,
  FACE_HOOK,
  FACE_LEG_R,
  FACE_SEGS,
  FACE_TAIL,
  FACE_TAIL_R,
  FACE_TAIL_TIP,
  FLESH,
  GRIP_BEAT,
  GRIP_CLOSE,
  GRIP_FROM,
  GRIP_LAG,
  GRIP_OVER,
  GRIP_SLAM,
  GRIP_SQUEEZE,
  GRIP_THROB,
  HUSK_K,
  LAND_S,
  LEGS,
  LEG_AT,
  LEG_LIFT,
  OPEN_LIFT,
  OPEN_REACH,
  OWN_AHEAD,
  OWN_K,
  OWN_KZ,
  OWN_SPREAD,
  PLATE,
  PLATE_FACE,
  PLATE_LIFT,
  PROFILE,
  RIDE_BEAT,
  RIDE_K,
  SINEW,
  SINK,
  SWELL,
} from './data';
import type { Fit } from './data';
import { limb } from './shape';

/** The head a crawler holds: where the eyes are, where they look (yaw zero faces -z, pitch up). */
export interface Head {
  eye: Vec3;
  yaw: number;
  pitch: number;
  /** The victim's own eyes: the camera itself, not his face seen by another. */
  own: boolean;
  /** The head joint as the rig posed it (place and turn), when the body is drawn: its face is there. */
  joint?: [Vec3, Quat];
  /** Its shape, when it is not the man's bare skin (HELMET_FIT, HUNTER_FIT). */
  fit?: Fit;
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
/** The tail's radius at each of its joints on the head. */
const TAIL_RS = FACE_TAIL.map(
  (_, i) => FACE_TAIL_R + ((FACE_TAIL_TIP - FACE_TAIL_R) * i) / (FACE_TAIL.length - 1),
);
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
/** Its shape (Head.fit), set with it. */
let FIT = BARE_FIT;
const frame = (head: Head) => {
  FIT = (!head.own && head.joint && head.fit) || BARE_FIT;
  if (head.joint && !head.own) {
    const [at, q] = head.joint;
    X.splice(0, 3, ...turn(q, [1, 0, 0]));
    Y.splice(0, 3, ...turn(q, [0, 1, 0]));
    Z.splice(0, 3, ...turn(q, [0, 0, 1]));
    O.splice(0, 3, ...[0, 1, 2].map(i => at[i] + Y[i] * FIT.up));
    [K, KY, KZ] = FIT.stretch;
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

/** The middle of the row bare() last read, its z. */
let midZ = 0;
/**
 * The skin at `a` radians round from ahead (positive to his right) and the height `y` of the man's
 * head: the rows of the head's own shape (FIT) that stand for PROFILE's there, an ellipse round each.
 */
const bare = (a: number, y: number): Vec3 => {
  let i = 1;
  while (i < PROFILE.length - 1 && PROFILE[i][0] < y) {
    i++;
  }
  const k = clamp((y - PROFILE[i - 1][0]) / (PROFILE[i][0] - PROFILE[i - 1][0]));
  const [p, q] = [FIT.rows[i - 1], FIT.rows[i]];
  const at = (j: number) => (p[j] ?? 0) + ((q[j] ?? 0) - (p[j] ?? 0)) * k;
  const c = Math.cos(a);
  midZ = at(4);
  return [at(1) * Math.sin(a), at(0), midZ - c * at(c > 0 ? 2 : 3)];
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
  const cz = midZ;
  const [a0, a1, y0, y1] = [bare(a - EPS, y), bare(a + EPS, y), bare(a, y - EPS), bare(a, y + EPS)];
  const ta = [0, 1, 2].map(i => a1[i] - a0[i]);
  const ty = [0, 1, 2].map(i => y1[i] - y0[i]);
  const m = [
    ty[1] * ta[2] - ty[2] * ta[1],
    ty[2] * ta[0] - ty[0] * ta[2],
    ty[0] * ta[1] - ty[1] * ta[0],
  ];
  const l = Math.hypot(...m) || 1;
  const sign = m[0] * p[0] + m[2] * (p[2] - cz) + m[1] * (p[1] - FIT.rows[MID_ROW][0]) < 0 ? -1 : 1;
  for (let i = 0; i < 3; i++) {
    n[i] = (sign * m[i]) / l;
  }
  if (ea && ey) {
    const [la, ly] = [Math.hypot(...ta) || 1, Math.hypot(...ty) || 1];
    for (let i = 0; i < 3; i++) {
      [ea[i], ey[i]] = [ta[i] / la, ty[i] / ly];
    }
  }
  return [0, 1, 2].map(i => p[i] + n[i] * lift * FIT.size - (i === 2 ? out : 0)) as Vec3;
};

const [N, EA, EY]: Vec3[] = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];
/** The row whose height the normals turn out from, the face's middle. */
const MID_ROW = 6;

/**
 * Lays one of its segments over the face: the ball of `detail` round the band `half` radians round
 * from ahead each way and `h` metres up and down from `mid`, its belly `under` off the skin,
 * its back a dome `dome` high over `base`, `out` metres ahead of the face; in `rgb`, `wet` in the
 * glossy layer.
 */
const lay = (
  v: Out,
  detail: number,
  half: number,
  mid: number,
  h: number,
  dome: number,
  under: number,
  base: number,
  out: number,
  rgb: number[],
  wet: boolean,
) => {
  const ball = ballOf(detail);
  const a = room(v, ball.length);
  let at = v.length;
  // The back's slope round the face and up it, its belly facing in.
  const [ka, kb] = [dome / (half * 0.09), dome / h];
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
    const p = world(surf(x * half, mid + y * h, up > 0 ? base + dome * up : under, out, N, EA, EY));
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
    a[at++] = ball[i + 6] * rgb[0];
    a[at++] = ball[i + 7] * rgb[1];
    a[at++] = wet ? MOTTLED : ball[i + 8];
    a[at++] = ball[i + 9] * rgb[2];
  }
  v.length = at;
};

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
  const from = v.length;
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
  // Its segments down the face, the mouth at the chin: wet flesh, each under its ribbed plate,
  // throbbing with the squeeze, the wave running up from the mouth.
  const detail = head.own ? BELLY_DETAIL.length - 1 : lod;
  const grow = 0.6 + 0.4 * ease;
  FACE_SEGS.forEach(([mid, h, half, d], i) => {
    const dome = d * (1 + GRIP_THROB * beat(i * 0.5)) * grow;
    lay(v, detail, half, mid, h, dome, -SINK, 0, out, FLESH, true);
    const [pa, ph, pd] = PLATE_FACE;
    const plate = i ? PLATE : SINEW;
    // Its underside inside the flesh, not on the flesh's own.
    lay(v, detail, half * pa, mid + h * 0.1, h * ph, dome * pd, 0, PLATE_LIFT, out, plate, false);
  });
  // The legs: open at the slam, then closing round the head, the front pair first, overshooting;
  // squeezing with each beat, further round and their knees higher. A level coarser than the body.
  const thin = Math.max(0, lod - 1);
  const ribs = lod > 1 ? SINEW : undefined;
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
    const joints = LEG_AT.map((f, j) => {
      const g = f * reach;
      const lift =
        LEG_LIFT[j] +
        open * OPEN_LIFT * f * (j === LEG_AT.length - 1 ? 0.7 : 1) +
        (j === 2 ? 0.012 * q : 0) +
        spread * Math.min(1, 2 * f);
      return world(surf(x * (a0 + (a1 - a0) * g), b0 + (b1 - b0) * g, lift, out, N));
    });
    limb(v, thin, joints, FACE_LEG_R, K * FIT.size, FLESH, ribs, SWELL, FACE_HOOK, SINEW);
  }
  // Its tail over the crown and down the back of the skull, laid there after the front legs; in
  // his own eyes only its root, up to the crown (the rest, squashed to his eyes, would cross them).
  const w = ride ? 1 : s < GRIP_SLAM ? 0 : settle(clamp((s - GRIP_SLAM - 0.1) / GRIP_CLOSE));
  const tail = (head.own ? FACE_TAIL.slice(0, 3) : FACE_TAIL).map(([a, y, lift]) =>
    world(surf(a * Math.max(0.1, w), y, lift + (1 - Math.min(1, w)) * 0.04, out, N)),
  );
  limb(v, lod, tail, TAIL_RS, K * FIT.size, FLESH, lod ? PLATE : undefined);
  // It lands at its size in the leap and draws in to the head's, about its belly on the face.
  const landed = clamp(s / LAND_S);
  if (landed < 1) {
    const k = HUSK_K + (1 - HUSK_K) * landed * landed * (3 - 2 * landed);
    const mid = world(surf(0, FACE_SEGS[1][0], 0, out, N));
    const a = room(v, 0);
    for (let i = from; i < v.length; i += STRIDE) {
      for (let j = 0; j < 3; j++) {
        a[i + j] = mid[j] + (a[i + j] - mid[j]) * k;
      }
    }
  }
};
