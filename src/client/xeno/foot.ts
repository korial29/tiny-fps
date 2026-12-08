// The xenomorph's foot: its long metatarsal on the foot joint down to the knotted joint at the
// ground, and its toes on the toe joint, lying flat ahead of it (data/foot.ts).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { SINEW } from './body';
import { CLAW } from './data/body';
import { CHITIN_X, SIDES } from './data/common';
import {
  CLAW_DOWN,
  CONDYLES,
  CONDYLE_R,
  HEEL_TOE,
  HEEL_TOE_R,
  KNOBS,
  KNOB_R,
  KNUCKLE_R,
  KNUCKLE_UP,
  META_DOWN,
  TOE_AT,
  TOE_FAR,
  TOE_KNUCKLES,
  TOE_R,
  TOE_ROOT,
  TOE_SPLAY,
  TOE_UP,
  WRAP,
  WRAP_R,
} from './data/foot';
import { FOOT_TIP, META_CORD, META_R, META_SPREAD, TOES, TOE_CLAW } from './data/limbs';
import { rounded } from './limbs';

/**
 * Its foot on a foot joint (the user, 2026-11-15: an arched sole, tendons and toes): the bone out
 * of the ankle's arch (ankle.ts), bowing up along its top into an arch, then thickening down into
 * the joint at the ground (the twelfth pass): two broad condyles side by side over the ball
 * (FOOT_TIP), a knob each side of them. Three tendons stand out over the instep from the ankle down
 * over the joint, where toes() carries them on to the claws; a cord behind. The pose stands it near
 * upright (prowl() in soldier.ts): a third segment to the leg.
 */
export const metatarsal = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const soft = rounded(lod);
  const n = SIDES[2][lod];
  const [x, y, z] = FOOT_TIP;
  /** A point along the foot, k from the ankle (0) to the ball (1), lifted by the arch. */
  const along = (k: number, up = 0, side = 0): Vec3 => [
    x * k + side,
    // A plantar arch (the user, 2026-11-17): the bone bows well up between the heel and the ball.
    y * k + 0.042 * Math.max(Math.sin(Math.PI * k), 0) ** 0.8 + up,
    z * k,
  ];
  /** A point [across, ahead, up the bone] from the ball, mirrored by `s`: ahead of the bone's bowed middle there. */
  const tip = ([a, b, c]: number[], s = 1): Vec3 => along(1 + c / z, b, s * a);
  soft(
    out,
    at,
    q,
    [[0, 0.006, -0.05], along(0.2), along(0.5), along(0.8), along(0.9)],
    // From inside the ankle's arch (ankleOf() in ankle.ts: the eleventh pass), lean (the user,
    // 2026-11-17), narrower across on the eighth pass, the cord behind giving its depth, then
    // swelling down into the joint at the ground (META_DOWN, the twelfth pass).
    META_DOWN.map(r => r * META_R),
    n,
    CHITIN_X,
  );
  // The joint at the ground: its two condyles, and its knobs out at the sides; far, one condyle
  // as wide as both, and no knobs.
  if (!lod) {
    soft(
      out,
      at,
      q,
      CONDYLES.map(p => tip(p, 0)),
      CONDYLE_R.map(r => r * 1.3),
      n,
      CHITIN_X,
    );
  }
  for (const s of lod ? [-1, 1] : []) {
    soft(
      out,
      at,
      q,
      CONDYLES.map(p => tip(p, s)),
      CONDYLE_R,
      n,
      CHITIN_X,
    );
    soft(
      out,
      at,
      q,
      KNOBS.map(p => tip(p, s)),
      KNOB_R,
      n,
      CHITIN_X,
    );
  }
  // Near and close, a cord each side wrapping the joint over its knob (WRAP).
  for (const s of lod ? [-1, 1] : []) {
    soft(
      out,
      at,
      q,
      WRAP.map(p => tip(p, s)),
      WRAP_R,
      SIDES[0][lod],
      SINEW,
    );
  }
  // The cord behind the standing metatarsal (META_CORD, the eighth pass), down into the joint.
  soft(
    out,
    at,
    q,
    [
      [0, -0.034, 0.004],
      [x * 0.5, y * 0.5 - 0.004 * META_R, z * 0.5],
      [x * 0.85, y * 0.85 - 0.01 * META_R, z * 0.85],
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
        along(0.13, lie(0.021 * META_R, w * 0.5 * META_R) - 0.004, w * 0.5 * META_R),
        // On the bone's round, not over its corner: a tendon out at the side lies lower.
        along(0.35, lie(0.021 * META_R, w * 0.8 * META_R), w * 0.8 * META_R),
        along(0.7, lie(0.017 * META_R, w * 1.4 * META_R), w * 1.4 * META_R),
        // Down over the joint's front, wrapping its condyles, into the toe.
        tip([t * 0.022, CONDYLE_R[1] + 0.006, 0.03]),
        tip([t * 0.024, CONDYLE_R[1] + 0.004, 0.008]),
      ],
      [0.004, 0.005, 0.005, 0.0055, 0.005],
      SIDES[0][lod],
      SINEW,
    );
  }
};

/**
 * Its toes at the end of the foot (FOOT_TIP), on the toe joint, level: three long thick digits lying
 * flat ahead (the twelfth pass, the user 2026-12-08: a raptor's, not spidery), each of three
 * phalanges with a knuckle standing over each joint, its tendon along its top and at its end a
 * hooked claw of bone into the floor; behind, the heel resting on the floor, with a short claw.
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
        [tx, ty + 0.004, tz + 0.008 * d],
        [tx * 1.03, ty + 0.009, tz - 0.026 * k * d],
        [tx * 1.07, ty + 0.002, tz - 0.048 * k * d],
        [tx * 1.1, ty - CLAW_DOWN * k, tz - 0.062 * k * d],
      ],
      [0.0125, 0.009, 0.0055, 0],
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
        [0.005, 0.0045, 0.004, 0.0035, 0.003],
        SIDES[0][lod],
        SINEW,
      );
    }
    claw(p[p.length - 1], 1, TOE_CLAW);
  }
  soft(out, at, q, HEEL_TOE as Vec3[], HEEL_TOE_R, n, CHITIN_X);
  claw(HEEL_TOE[2] as Vec3, -1, 0.5);
};
