// The kusarigama in the ninja's own view, and on the others' runners: what poses the arms each frame
// and what drawHook() needs to draw it (draw.ts).
import type { PlayerState } from '../../../shared/types';
import { onChain } from '../../../shared/ninja/grapple';
import { TAU } from '../../../shared/physics';
import { add, basis, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, solve } from '../../rig';
import type { Pose } from '../../rig';
import { lifeOf } from '../grip';
import { THROWN, throwHand } from '../wind';
import type { Wind } from '../wind';
import { swayOf } from '../view';
import type { Stride } from '../view';
import { hookArms } from './arms';
import { beatOf } from './beat';
import type { Beat, Reel } from './beat';
import { outlet } from './wrist';
import {
  APART,
  BREATH,
  FULL_STRIDE,
  LOW,
  OWN_SWAY,
  SEEN_EYE,
  STEP_SWAY,
  WALK_STILL,
  SWINGS_X,
  SWINGS_Z,
  SWINGS_STRIDE,
  CHAIN_CURL,
  HOLD,
  OWN_HOLDS,
  SEEN_HOLDS,
} from './data';

/** The kusarigama in hand as last posed. */
export interface Held {
  beat: Beat;
  /** The weight's swing from straight down (x, z), and the eye's space to the world. */
  lean: [number, number];
  turn: (v: Vec3) => Vec3;
  /** The left fist, where the chain leaves: in the eye's space (his own), and in the world. */
  tip: Vec3;
  fist: Vec3;
  /** The right one, which swings the sickle, as `tip`. */
  swing: Vec3;
}

/** Whether `p` holds it. */
export const hookIn = (p: PlayerState) => throwHand(p) == THROWN.HOOK;

/** How the weight swings: its own slow circle, and the stride's. */
const leanOf = ({ clock, phase, amp }: Stride): [number, number] => [
  SWINGS_X[0] * Math.sin(clock * SWINGS_X[1]) + SWINGS_STRIDE[0] * amp * Math.sin(TAU * phase),
  SWINGS_Z[0] * Math.sin(clock * SWINGS_Z[1] + SWINGS_Z[2]) +
    SWINGS_STRIDE[1] * amp * Math.cos(TAU * phase),
];

/** The left fist's sway is the right one's at its own pace and start (guard.ts): they never move as one. */
const apart = (s: Stride): Stride => ({ ...s, clock: s.clock * APART.pace + APART.start });

/** Poses both arms of `q` on it in his own view, `take` of the way, and closes his hands in `curls`. */
export const hookView = (
  q: Pose,
  w: Wind,
  reel: Reel,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  take: number,
  stride: Stride,
  curls: number[],
): Held => {
  const beat = beatOf(w, reel);
  const still = 1 - Math.min(1, stride.amp * WALK_STILL);
  // Off its hold it comes up from under the view.
  const low: Vec3 = [0, -LOW * (1 - take), 0];
  const float = (s: Stride): Vec3 =>
    add(add(swayOf(s, 0, OWN_SWAY).off, lifeOf(s.clock, still).off), low);
  hookArms(q, OWN_HOLDS, beat, eye, turn, take, stride.clock, [
    float(apart(stride)),
    float(stride),
  ]);
  curls[0] += (CHAIN_CURL - curls[0]) * take;
  // Its chain is thinner than the sickle's shaft.
  curls[1] += (HOLD.curl + (CHAIN_CURL - HOLD.curl) * beat.reap - curls[1]) * take;
  const s = solve(q);
  const fist = outlet(s.pos[J.HAND_L], s.rot[J.HAND_L], true);
  const seen = (p: Vec3): Vec3 => {
    const d = sub(p, eye);
    return [dot(d, turn([1, 0, 0])), dot(d, turn([0, 1, 0])), dot(d, turn([0, 0, 1]))];
  };
  const swing = seen(outlet(s.pos[J.HAND_R], s.rot[J.HAND_R], false));
  return { beat, lean: leanOf(stride), turn, tip: seen(fist), fist, swing };
};

/** Poses both arms of a runner's `pose` on it, his head at `head`: along his look as far as a throw, a pull or a cut takes it. */
export const hookRunner = (
  pose: Pose,
  p: PlayerState,
  w: Wind,
  reel: Reel,
  head: Vec3,
  clock: number,
  phase: number,
): Held => {
  const beat = beatOf(w, reel);
  const aim = Math.max(beat.cast, beat.haul, beat.cut);
  // Pulled to a wall, along the chain.
  const on = onChain(p.mode) ? sub([p.biteX!, p.biteY!, p.biteZ!], head) : undefined;
  const [r, u, f] = on
    ? basis(Math.atan2(-on[0], -on[2]), Math.atan2(on[1], Math.hypot(on[0], on[2])))
    : basis(p.yaw, p.pitch * aim);
  const turn = (v: Vec3): Vec3 =>
    [0, 1, 2].map(i => r[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const eye = add(head, turn([0, 0, SEEN_EYE]));
  const stride = { clock, phase, amp: Math.min(1, Math.hypot(p.vx, p.vz) / FULL_STRIDE) };
  const step = STEP_SWAY * stride.amp * Math.sin(TAU * phase);
  const breath = BREATH[0] * Math.sin(clock * BREATH[1]);
  hookArms(pose, SEEN_HOLDS, beat, eye, turn, reel.take, clock, [
    [0, breath, step],
    [0, breath, -step],
  ]);
  const s = solve(pose);
  const fist = outlet(s.pos[J.HAND_L], s.rot[J.HAND_L], true);
  const swing = outlet(s.pos[J.HAND_R], s.rot[J.HAND_R], false);
  return { beat, lean: leanOf(stride), turn, tip: fist, fist, swing };
};
