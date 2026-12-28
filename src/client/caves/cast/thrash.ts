// The man with a crawler climbing him (the scene `latched`): folded over the leg it has, beating at it, that leg kicked
// out; then arched and wrenched about, his hands behind his back after it; then ducked, clawing at his neck, until the
// latch's own fight has him (survival/crawler/struggle.ts). Laid over his gait as Runner.pin.
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve } from '../../rig';
import type { Pose } from '../../rig';
import { kit } from '../../classes/kit';
import { ease, span } from '../../shape/ease';
import {
  BACK,
  BLEND,
  ELBOWS,
  HANDS,
  KICK,
  LIVE,
  REEL,
  SHRUG,
  TENSE,
  TWIST,
  WRIST,
} from './latched.data';
import { through } from './track';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** This kill's own small motions (Poses.drift). */
const SEED = 0.37;

/** `pose` as he fires and gives ground, `e` ticks into the scene, `w` of it: braced and jumpy, his weapon where the gait has it. */
export const tense = (pose: Pose, e: number, w: number): Pose => {
  const { drift, off, spine } = kit.poses;
  const [r, , f] = basis(pose.yaw, 0);
  const n = (k: number, at = e) => drift(at, SEED, k);
  const q = spine(pose, [[0, 0.16, 0]], e, w, {
    breath: 0.05 * n(1),
    also: x => [TENSE.back * n(2, 1.3 * x), TENSE.back * n(3, 1.7 * x)],
    twist: TENSE.twist * n(4, 1.4 * e),
    nod: 0.7,
    shift: off([0, 0, 0], r, f, w * TENSE.hips * n(5), w * TENSE.hips * n(6), -0.03 * w),
  });
  // His fore hand turned a little under the barrel as he aims down: the hold's own is at the end of a forearm's turn.
  q.rot[J.HAND_L] = mul(q.rot[J.HAND_L], axis(Y, w * TENSE.hand));
  q.rot[J.HEAD] = mul(
    q.rot[J.HEAD],
    mul(axis(Y, w * TENSE.head * n(7)), axis(Z, w * TENSE.head * n(8))),
  );
  return q;
};

/**
 * `pose` `e` ticks after it has his face: the latch's own fight (struggle.ts) thrown about, large enough to read from across the
 * chasm. The trunk alone turns, the loins first: his arms, his head and what is on it ride on it as they are.
 */
export const reel = (pose: Pose, e: number): Pose => {
  const w = ease(span(e, REEL.in[0], REEL.in[1])) * (1 - ease(span(e, REEL.out[0], REEL.out[1])));
  const { drift } = kit.poses;
  const n = (k: number, at = e) => drift(at, SEED, k);
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  const turn = (j: number, x: number, y: number, z: number) =>
    (q.rot[j] = mul(q.rot[j], mul(axis(Y, y), mul(axis(Z, z), axis(X, x)))));
  for (const [j, share, late] of REEL.trunk) {
    const [curl, side, twist] = through(REEL.throws, e - late);
    turn(
      j,
      -share * w * (curl + REEL.live * n(50 + j)),
      share * w * (twist + REEL.live * n(60 + j)),
      share * w * (side + REEL.live * n(70 + j)),
    );
  }
  // Each shoulder works on its own, and his toes at the floor.
  for (const [sd, clavicle, toe] of [
    [-1, J.CLAVICLE_L, J.TOE_L],
    [1, J.CLAVICLE_R, J.TOE_R],
  ]) {
    turn(clavicle, 0, 0, sd * REEL.shoulder * n(80 + sd, e * (1 + 0.22 * sd)));
    turn(toe, REEL.toe * (0.5 + 0.5 * n(84 + sd)), 0, 0);
  }
  const [left, right, wrist] = through(REEL.eased, e);
  turn(J.FOOT_L, left, 0, 0);
  turn(J.FOOT_R, right, 0, 0);
  turn(J.HAND_L, wrist, 0, 0);
  return q;
};

/** `pose` `e` ticks after it has his leg. */
export const thrash = (pose: Pose, e: number): Pose => {
  const w =
    ease(span(e, BLEND.in[0], BLEND.in[1])) * (1 - ease(span(e, BLEND.out[0], BLEND.out[1])));
  if (w <= 0) {
    return pose;
  }
  const { drift, tremble, off, spine, seized, hinged } = kit.poses;
  const [r, , f] = basis(pose.yaw, 0);
  const n = (k: number, at = e) => drift(at, SEED, k);
  const [twist, pitch, turned, tilt] = through(TWIST, e);
  const [kx, kz, ky] = through(KICK, e);
  const q = spine(pose, BACK, e, w, {
    breath: 0.05 * n(1),
    also: x => [LIVE.back * n(2, x), 1.4 * LIVE.back * n(3, x)],
    twist: twist + LIVE.twist * n(4),
    nod: 0.3,
    shift: off(
      [0, 0, 0],
      r,
      f,
      w * LIVE.hips * n(5),
      w * LIVE.hips * n(6),
      -0.05 * w * (1 + 0.5 * n(7)),
    ),
    move: new Map([[J.THIGH_R, off([0, 0, 0], r, f, w * kx, w * kz, w * ky)]]),
  });
  // The neck leads the head a little: each with its own part and its own wander.
  for (const [j, k, lead] of [
    [J.NECK, 0.45, 2],
    [J.HEAD, 0.6, 0],
  ]) {
    const [, p, y, z] = lead ? through(TWIST, e + lead) : [twist, pitch, turned, tilt];
    q.rot[j] = mul(
      q.rot[j],
      mul(
        axis(Y, w * k * (y + LIVE.head * n(8 + j))),
        mul(
          axis(X, w * k * (p + LIVE.head * n(10 + j))),
          axis(Z, w * k * (z + LIVE.head * n(12 + j))),
        ),
      ),
    );
  }
  // Each shoulder goes up with its own hand, a little after it.
  for (const [sd, j, keys] of [
    [1, J.CLAVICLE_R, HANDS.right],
    [-1, J.CLAVICLE_L, HANDS.left],
  ] as const) {
    const lift = SHRUG.lift * (through(keys, e - SHRUG.lag)[2] + 0.1) + SHRUG.live * n(30 + sd);
    q.rot[j] = mul(q.rot[j], axis(Z, w * sd * lift));
  }
  const s = solve(q);
  const a = w * ease(span(e, BLEND.arms[0], BLEND.arms[1]));
  for (const [sd, arm, keys] of [
    [1, J.ARM_R, HANDS.right],
    [-1, J.ARM_L, HANDS.left],
  ] as const) {
    if (a <= 0) {
      break;
    }
    const [out, ahead, up] = through(keys, e);
    const live = (k: number) => LIVE.hands * (n(20 + k + 3 * sd) + 0.4 * tremble(e, SEED, k + sd));
    const to = off(s.pos[J.CHEST], r, f, sd * out + live(0), ahead + live(1), up + live(2));
    const high = ease(span(up, 0.04, 0.3));
    const [px, pz, py] = ELBOWS.low.map((v, i) => v + (ELBOWS.high[i] - v) * high);
    const pole = off([0, 0, 0], r, f, sd * px, pz, py);
    const own = [q.rot[arm], q.rot[arm + 1], q.rot[arm + 2]];
    seized(q, arm, to, pole, 1, s);
    hinged(q, arm, pole);
    // From the arms as the gait has them, joint by joint: an arc, not the straight way across his chest.
    const grab = axis(X, WRIST[0] + WRIST[1] * n(40 + sd));
    own.forEach((o, i) => (q.rot[arm + i] = slerp(o, i < 2 ? q.rot[arm + i] : grab, a)));
  }
  return q;
};
