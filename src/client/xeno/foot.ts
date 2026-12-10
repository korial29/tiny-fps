// The xenomorph's foot: its long metatarsal on the foot joint down to the rounded knuckle at the
// ground, and its forefoot on the toe joint, out of that knuckle along the floor (data/foot.ts).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { SINEW } from './body';
import { CLAW, CLAW_TIP } from './data/body';
import { CHITIN_X, SIDES } from './data/common';
import {
  FLOOR,
  FLOOR_TILT,
  FOREFOOT,
  HEEL_TOE,
  HEEL_TOE_R,
  KNUCKLE,
  KNUCKLE_RADII,
  META_DOWN,
  META_RIDGES,
  NAIL_DARK,
  RIDGE_AT,
  STOOD,
  TOES_X,
  TOE_FAN,
  TOE_ARCH,
  TOE_NAIL,
} from './data/foot';
import { FOOT_TIP, META_CORD, META_R, META_SPREAD, TOES } from './data/limbs';
import { rounded } from './limbs';
import { shankBow } from './shank';

const [x, y, z] = FOOT_TIP;
/** A point along the foot on its joint, k from the ankle (0) to the ball (1), bowed as the segment. */
export const along = (k: number, up = 0, side = 0): Vec3 => [
  x * k + side,
  // Bowed back as the ankle's arch is (shankBow()), so the two run on as one line.
  y * k + shankBow(z * k) + up,
  z * k,
];

/**
 * Its foot on a foot joint (the user, 2026-11-15: an arched sole, tendons and toes): the bone out
 * of the ankle's arch (ankle.ts), bowing up along its top into an arch, then straight down into the
 * rounded knuckle over the ball (FOOT_TIP; the thirteenth pass), its dome the heel resting over the
 * floor. Three tendons lie along the instep from the ankle down to the knuckle; a cord behind. The
 * pose stands it near upright (prowl() in soldier.ts): a third segment to the leg.
 */
export const metatarsal = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const soft = rounded(lod);
  const n = SIDES[2][lod];
  const [s, c] = [Math.sin(STOOD), Math.cos(STOOD)];
  /** A point [up, ahead] of the ball as the standing toes see it (STOOD), on the foot joint. */
  const stood = ([u, f]: number[]): Vec3 => [x, y + u * s + f * c, z + u * c - f * s];
  soft(
    out,
    at,
    q,
    [
      [0, shankBow(-0.065) - 0.012, -0.065],
      along(0.2),
      along(0.5),
      along(0.8),
      ...KNUCKLE.map(stood),
    ],
    // From inside the ankle's arch (ankleOf() in ankle.ts: the eleventh pass), lean (the user,
    // 2026-11-17), narrower across on the eighth pass, the cord behind giving its depth, then the
    // knuckle (the thirteenth pass).
    [...META_DOWN.map(r => r * META_R), ...KNUCKLE_RADII],
    n,
    CHITIN_X,
  );
  // The cord behind the standing metatarsal (META_CORD, the eighth pass), down into the knuckle.
  soft(
    out,
    at,
    q,
    [
      [0, -0.034, 0.004],
      // Along the bone's back, its bow followed (the fourteenth pass: off the slimmer bone it hung).
      along(0.5, -0.75 * META_DOWN[2] * META_R),
      along(0.85, -0.7 * META_DOWN[3] * META_R),
    ],
    META_CORD,
    SIDES[1][lod],
    CHITIN_X,
  );
  if (!lod) {
    return;
  }
  /** How high over the bone's middle its skin is, `side` out from it, where it is `r` thick. */
  const lie = (r: number, side: number) => Math.sqrt(Math.max(r * r - side * side, 0)) + 0.001;
  for (const [t] of TOES) {
    const w = t * META_SPREAD;
    soft(
      out,
      at,
      q,
      [
        // Out of the ankle's arch's front (ankle.ts), lying on it, not bridging its corner.
        along(0.13, lie(META_DOWN[1] * META_R, w * 0.5 * META_R) - 0.004, w * 0.5 * META_R),
        // On the bone's round, not over its corner: a tendon out at the side lies lower.
        along(0.35, lie(META_DOWN[1] * META_R, w * 0.8 * META_R), w * 0.8 * META_R),
        along(0.7, lie(META_DOWN[2] * META_R, w * 1.4 * META_R), w * 1.4 * META_R),
        // Sinking into the knuckle's front (the thirteenth pass: it crossed the joint in the air).
        along(0.86, lie(META_DOWN[3] * META_R, w * 1.6 * META_R) - 0.004, w * 1.6 * META_R),
      ],
      [0.004, 0.005, 0.005, 0.004],
      SIDES[0][lod],
      SINEW,
    );
  }
  // Its bony crests down its back's sides (META_RIDGES, the fourteenth pass: a worked bone, not a
  // round tube), half sunk in it, winding a little round it.
  const thick = [META_DOWN[1], META_DOWN[1], META_DOWN[2], META_DOWN[3]];
  for (const [a, turn, r] of META_RIDGES) {
    soft(
      out,
      at,
      q,
      RIDGE_AT.map((k, i) => {
        const b = a + (turn * i) / (RIDGE_AT.length - 1);
        // Sunk past their middle: crests standing out of it, not rods lying on it.
        const o = thick[i] * META_R - r * 0.4;
        return along(k, o * Math.cos(b), o * Math.sin(b));
      }),
      RIDGE_AT.map((_, i) => r * (i && i < RIDGE_AT.length - 1 ? 1 : 0.6)),
      SIDES[0][lod],
      CHITIN_X,
    );
  }
};

/**
 * Its forefoot at the end of the foot (FOOT_TIP), on the toe joint of side `s` (1 the right),
 * level: real feet (the user, 2026-12-09): the ball's rolls out of the knuckle (FOREFOOT), five short
 * round toes, the big toe inside and thickest (TOES_X), resting on the floor, each with a short
 * sharp nail hooked down, dark at its point; behind, the heel's pad.
 */
export const toes = (out: Out, at: Vec3, q: Quat, lod: number, s: number) => {
  const soft = rounded(lod);
  // Round, not faceted (the user, 2026-11-17).
  const n = SIDES[2][lod];
  /** The floor's height `f` ahead of the ball. */
  const floor = (f: number) => -FLOOR + FLOOR_TILT * f;
  // The big toe inside: toward the other foot, -x on the right.
  for (const [f, up, xb, rb, xl, rl] of FOREFOOT) {
    soft(
      out,
      at,
      q,
      [
        [-s * xb, up + floor(f), -f],
        [0, up + floor(f), -f],
        [s * xl, up + floor(f) - 0.002, -f + 0.004],
      ],
      [rb, (rb + rl) / 2, rl],
      n,
      CHITIN_X,
      -1,
      true,
      // Across the foot: its rings steadied on its length's way.
      [0, 0, 1],
    );
  }
  for (const [o, root, l, r] of TOES_X) {
    const x = -s * o;
    const fan = Math.sign(x) * TOE_FAN * l;
    // Resting on the floor under each point.
    const lie = (f: number) => r + floor(f);
    const p: Vec3[] = [
      [x, lie(root - 0.01) + 0.003, -root + 0.01],
      [x + fan * 0.45, lie(root + l * 0.45) + r * TOE_ARCH, -root - l * 0.45],
      [x + fan, lie(root + l) - r * 0.25, -root - l],
    ];
    soft(
      out,
      at,
      q,
      lod ? p : [p[0], p[2]],
      lod ? [r, r * 0.92, r * 0.72] : [r, r * 0.72],
      n,
      CHITIN_X,
    );
    if (!lod) {
      continue;
    }
    // Its nail along its top, out past the tip and hooked down to a point over the floor.
    const [tx, ty, tz] = p[2];
    const [reach, hook, wide] = TOE_NAIL;
    const nail = (k: number): Vec3 => [
      tx + fan * 0.1 * k,
      ty + r * 0.62 * (1 - k) - r * hook * k * k + 0.001,
      tz + r * 0.2 - r * (reach + 0.2) * k,
    ];
    const cut = 1 - NAIL_DARK;
    soft(
      out,
      at,
      q,
      [nail(0), nail(cut / 2), nail(cut)],
      [r * wide, r * wide * 0.8, r * wide * 0.5],
      SIDES[1][lod],
      CLAW,
    );
    soft(
      out,
      at,
      q,
      [nail(cut), nail(cut + NAIL_DARK / 2), nail(1)],
      [r * wide * 0.5, r * wide * 0.25, 0],
      SIDES[1][lod],
      CLAW_TIP,
    );
  }
  soft(out, at, q, HEEL_TOE as Vec3[], HEEL_TOE_R, n, CHITIN_X);
};
