// The ninja's body through his crossbow's reload, as the others see it: his hips and his head
// (data.ts BODY_KEYS) under the hold (soldier/carry.ts), and his left arm on the magazine. No DOM.
import { keyed } from '../../../body/keyed';
import { wield } from '../../../body/wield';
import { RIFLE_HOLD } from '../../../gun/rifle';
import { mix, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, REST, axis, mul, slerp } from '../../../rig';
import type { Pose, Quat, solve } from '../../../rig';
import { FORE_DOWN, FORE_TILT } from '../../../soldier/data/carry';
import { ABSORB, ARM, BODY_KEYS, LEAD, THIGHS } from './data';
import type { Swapping } from './hand';

const RAD = Math.PI / 180;
/** Down (its front), to its left, tipped to its left, degrees. */
const bent = (down: number, left: number, tip: number): Quat =>
  mul(axis([0, 1, 0], left * RAD), mul(axis([1, 0, 0], -down * RAD), axis([0, 0, 1], tip * RAD)));

/** `from` with the hips giving and the head looking to the well at `s` of the reload. */
export const bowed = (from: Pose, s: number): Pose => {
  const [down, left, tip, hip, lean, bow] = keyed(BODY_KEYS, s);
  const rot = from.rot.slice();
  // The hips turn and tip, the thighs back under them, so that the feet stay where they are.
  const give = bent(bow, hip, lean);
  rot[J.PELVIS] = mul(rot[J.PELVIS], give);
  [J.THIGH_L, J.THIGH_R].forEach((j, i) => {
    const [, , , late, tipped, bowing] = keyed(BODY_KEYS, Math.max(s - THIGHS[i], 0));
    const was = bent(bowing, late, tipped);
    rot[j] = mul([-was[0], -was[1], -was[2], was[3]], rot[j]);
  });
  // The neck starts it, the head goes on.
  rot[J.NECK] = mul(rot[J.NECK], bent(0.4 * down, 0.3 * left, 0.3 * tip));
  rot[J.HEAD] = mul(rot[J.HEAD], bent(0.6 * down, 0.7 * left, 0.7 * tip));
  return { ...from, rot };
};

/** `from` taking the kick of a bolt (string.ts kickOf()): the hips and the head give, unalike. */
export const shaken = (from: Pose, [k, side, roll]: [number, number, number]): Pose => {
  if (!k) {
    return from;
  }
  const rot = from.rot.slice();
  const { hips, head, legs, ankles, collar } = ABSORB;
  rot[J.PELVIS] = mul(rot[J.PELVIS], bent(hips[0] * k, hips[1] * (0.4 * k + side), 0.5 * roll));
  [J.THIGH_L, J.THIGH_R].forEach((j, i) => {
    rot[j] = mul(bent(-hips[0] * k * legs[i], -hips[1] * side * legs[i], 0), rot[j]);
  });
  [J.FOOT_L, J.FOOT_R].forEach((j, i) => {
    rot[j] = mul(rot[j], bent(ankles[i] * k, 0, 0.5 * roll));
  });
  rot[J.CLAVICLE_L] = mul(rot[J.CLAVICLE_L], bent(0, 0.5 * collar * side, -collar * k));
  rot[J.NECK] = mul(rot[J.NECK], bent(0.6 * head[0] * k, 0.3 * head[1] * side, 0.4 * roll));
  rot[J.HEAD] = mul(rot[J.HEAD], bent(0.4 * head[0] * k, 0.7 * head[1] * side, 0.6 * roll));
  return { ...from, rot };
};

/** The left arm of `q` (solved: `s`) on the magazine as `h` says, `w` of the way, he facing along [right, up, ahead]. */
export const reaching = (
  q: Pose,
  s: ReturnType<typeof solve>,
  h: Swapping,
  [x, u, f]: Vec3[],
  w: number,
) => {
  // Under the crossbow as on its fore stock (soldier/carry.ts), the magazine's flank square in the palm.
  const [a, b, c] = mix(mix(ARM.under, ARM.flank, h.flank), ARM.belt, h.belt);
  const pole = [0, 1, 2].map(i => a * x[i] + b * u[i] + c * f[i]) as Vec3;
  const arm = { ...q, rot: q.rot.slice() };
  const slant = FORE_TILT[3] * (1 - h.flank);
  wield(
    arm,
    s,
    J.ARM_L,
    h.at,
    h.thumb,
    pole,
    h.fingers,
    RIFLE_HOLD,
    [Math.sin(slant), Math.cos(slant)],
    false,
    true,
    FORE_DOWN,
  );
  // The forearm's turn runs ahead of the wrist's or trails it (wield() halves it between them).
  const ahead =
    Math.sin(LEAD.rate[0] * h.share + LEAD.at) + 0.6 * Math.sin(LEAD.rate[1] * h.share);
  const line = unit(REST[J.HAND_L]);
  const d = LEAD.most * RAD * ahead;
  arm.rot[J.FOREARM_L] = mul(arm.rot[J.FOREARM_L], axis(line, d));
  arm.rot[J.HAND_L] = mul(axis(line, -d), arm.rot[J.HAND_L]);
  for (const j of [J.CLAVICLE_L, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
    q.rot[j] = slerp(q.rot[j], arm.rot[j], w);
  }
};
