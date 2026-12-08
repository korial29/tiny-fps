// The xenomorph's foot: its long metatarsal on the foot joint down to the rounded knuckle at the
// ground, and its toes on the toe joint, out of that knuckle along the floor (data/foot.ts).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { SINEW } from './body';
import { CLAW } from './data/body';
import { CHITIN_X, SIDES } from './data/common';
import {
  CLAW_DOWN,
  CLAW_SHORT,
  HEEL_TOE,
  HEEL_TOE_R,
  KNUCKLE,
  KNUCKLE_R,
  KNUCKLE_RADII,
  KNUCKLE_UP,
  META_BOW,
  META_DOWN,
  META_RIDGES,
  RIDGE_AT,
  STOOD,
  TOE_AT,
  TOE_FAR,
  TOE_KNUCKLES,
  TOE_R,
  TOE_ROOT,
  TOE_SPLAY,
  TOE_UP,
} from './data/foot';
import { FOOT_TIP, META_CORD, META_R, META_SPREAD, TOES, TOE_CLAW } from './data/limbs';
import { rounded } from './limbs';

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
  const [x, y, z] = FOOT_TIP;
  /** A point along the foot, k from the ankle (0) to the ball (1), lifted by the arch. */
  const along = (k: number, up = 0, side = 0): Vec3 => [
    x * k + side,
    // A plantar arch (the user, 2026-11-17): the bone bows well up between the heel and the ball.
    // Half as much on the fourteenth pass (0.042 before), so the slimmer bone runs on along the
    // ankle's arch's end (ankle.ts) instead of leaving it behind as a step.
    y * k + META_BOW * Math.max(Math.sin(Math.PI * k), 0) ** 0.8 + up,
    z * k,
  ];
  const [s, c] = [Math.sin(STOOD), Math.cos(STOOD)];
  /** A point [up, ahead] of the ball as the standing toes see it (STOOD), on the foot joint. */
  const stood = ([u, f]: number[]): Vec3 => [x, y + u * s + f * c, z + u * c - f * s];
  soft(
    out,
    at,
    q,
    [[0, 0.006, -0.05], along(0.2), along(0.5), along(0.8), ...KNUCKLE.map(stood)],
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
        const b = a + turn * i / (RIDGE_AT.length - 1);
        const o = thick[i] * META_R;
        return along(k, o * Math.cos(b), o * Math.sin(b));
      }),
      RIDGE_AT.map((_, i) => r * (i && i < RIDGE_AT.length - 1 ? 1 : 0.6)),
      SIDES[0][lod],
      CHITIN_X,
    );
  }
};

/**
 * Its toes at the end of the foot (FOOT_TIP), on the toe joint, level: three digits out of the
 * knuckle along the floor (the thirteenth pass, the user 2026-12-08: round and tapering, splayed,
 * not planks), each of three phalanges with a knuckle over each joint, its tendon along its top and
 * at its end a short hooked claw into the floor; behind, a short heel digit with its claw.
 */
export const toes = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const soft = rounded(lod);
  // Round, not faceted (the user, 2026-11-17).
  const n = SIDES[2][lod];
  /** The claw at a digit's end `e`, ahead by `d` (1, or -1 behind), `k` its size. */
  const claw = ([tx, ty, tz]: Vec3, d: number, k: number) =>
    soft(
      out,
      at,
      q,
      [
        [tx, ty + 0.003, tz + 0.006 * d],
        [tx * 1.02, ty + 0.007, tz - 0.026 * k * d],
        [tx * 1.04, ty + 0.002, tz - 0.05 * k * d],
        [tx * 1.06, ty - CLAW_DOWN * k, tz - 0.066 * k * d],
      ],
      [0.0105, 0.008, 0.005, 0],
      n,
      CLAW,
    );
  for (const [t, l] of TOES) {
    const p = TOE_AT.map((f, i): Vec3 => [t * TOE_SPLAY[i], TOE_UP[i], -TOE_ROOT - l * f]);
    const kept = lod ? p.map((_, i) => i) : TOE_FAR;
    soft(
      out,
      at,
      q,
      kept.map(i => p[i]),
      kept.map(i => TOE_R[i]),
      n,
      CHITIN_X,
    );
    // The knuckles over its two joints, and its tendon; far, the digit and its claw alone.
    if (lod) {
      TOE_KNUCKLES.forEach((i, k) => {
        const [kx, ky, kz] = p[i];
        soft(
          out,
          at,
          q,
          [
            [kx, ky + KNUCKLE_UP, kz + 0.008],
            [kx, ky + KNUCKLE_UP, kz - 0.006],
          ],
          [KNUCKLE_R[k], KNUCKLE_R[k] * 0.85],
          n,
          CHITIN_X,
        );
      });
      soft(
        out,
        at,
        q,
        p.map(([px, py, pz], i): Vec3 => [
          px,
          py + TOE_R[i] * 0.72 + (TOE_KNUCKLES.includes(i) ? KNUCKLE_UP : 0),
          pz,
        ]),
        [0.0045, 0.0045, 0.004, 0.0035, 0.003],
        SIDES[0][lod],
        SINEW,
      );
    }
    claw(p[p.length - 1], 1, TOE_CLAW * CLAW_SHORT);
  }
  soft(out, at, q, HEEL_TOE as Vec3[], HEEL_TOE_R, n, CHITIN_X);
  claw(HEEL_TOE[2] as Vec3, -1, 0.4);
};
