// The ninja's left hand in his own view while a weapon to throw is in his right (the user,
// 2026-12-03, after the same video as grip.ts): open in a guard before the right wrist, nearer the
// eye than it, the back of the hand to the eye, the fingers spread and loosely bent, pointing up
// and to the right; the forearm comes in from the bottom of the view, left of the right one. It
// floats as the right does, at its own slower pace, so the two hands never move as one; through a
// throw it drops and draws back toward the chest, then comes back. The others see freeLeft().
import { inv } from '../body/constants';
import { reach, twist } from '../body/reach';
import { frame } from '../gait/maths';
import { add, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, axis, mul, slerp, solve, turn as rotate } from '../rig';
import type { Pose, Quat } from '../rig';
import { TAU } from '../../shared/physics';
import { ownBalance } from './bomb/trunk';
import type { Throw } from './throw';
import { swayOf } from './view';
import {
  FLEX,
  FLEXING,
  FLOAT_LEFT,
  GUARDED,
  LOOSE,
  LOOSE_FOLLOW,
  OFF_WRIST,
  PACE,
  START,
  UNTAKEN,
} from './data/guard';

export { FLEX } from './data/guard';
import type { Stride } from './view';
import { FLOAT, LIFE } from './data/grip';

/** The guard in camera space (right, up, forward from the eye, m). */
export const GUARD = { ...GUARDED, fing: unit(GUARDED.fing) };
const LOOSE_FING = unit(LOOSE.fing);

/** LOOSE through the throw `th`: the fingers follow the hand's way. */
export const looseOf = (th?: Throw) => {
  const by = th ? ownBalance(th) : ([0, 0, 0] as Vec3);
  return {
    wrist: add(LOOSE.wrist, by),
    fing: unit(add(LOOSE_FING, mix([0, 0, 0], by, LOOSE_FOLLOW))),
  };
};

/**
 * Puts the left arm of `q`, `take` of the way, in the guard, for an eye at `eye` whose camera space
 * `turn` maps to the world: floating with `stride`, drawn back `counter` of the way (0 to 1) by a
 * throw. Returns its curl and spread.
 */
export const guardLeft = (
  q: Pose,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  take: number,
  stride: Stride = { phase: 0, amp: 0, clock: 0 },
  counter = 0,
  /** The right wrist in the world and its turn, as the right arm was posed: the palm rests on it. */
  on?: [Vec3, Quat],
  /** What it does instead of resting there (LOOSE). */
  free?: { wrist: Vec3; fing: Vec3 },
): [number, number] => {
  if (take < UNTAKEN) {
    return [0, 1];
  }
  const own = { ...stride, clock: stride.clock * PACE + START };
  const { off, spin } = swayOf({ ...own, amp: own.amp * LIFE.stride }, 0, FLOAT * FLOAT_LEFT);
  const bow = Math.sin(Math.PI * take);
  const fing = unit(turn(spin((free ?? GUARD).fing)));
  const away = add(
    add((free ?? GUARD).wrist, off),
    add(free ? [0, 0, 0] : mix([0, 0, 0], GUARD.back, counter), mix([0, 0, 0], GUARD.bow, bow)),
  );
  let wrist = add(eye, turn(away));
  // The back of the hand toward the eye: the way to the eye, square to the fingers.
  const backOf = (at: Vec3) => {
    const look = sub(eye, at);
    return unit(sub(look, mix([0, 0, 0], fing, dot(look, fing))));
  };
  if (on && !free && counter < OFF_WRIST) {
    // On the right wrist, which carries it as the right hand floats: the palm across the back of
    // the right wrist, its own float (`off`) on top, so that the two never part nor sink into each
    // other; a throw takes it off toward `away`.
    const [rw, rq] = on;
    const [rb, rf] = [rotate(rq, [1, 0, 0]), rotate(rq, [0, -1, 0])];
    const r0 = add(eye, turn(off));
    const palm = add(
      add(add(rw, mix([0, 0, 0], rb, GUARD.rest.out)), mix([0, 0, 0], rf, GUARD.rest.along)),
      add(mix([0, 0, 0], turn([1, 0, 0]), GUARD.rest.right), sub(r0, eye)),
    );
    const b = backOf(palm);
    const at = add(
      add(palm, mix([0, 0, 0], fing, -GUARD.palm[0])),
      mix([0, 0, 0], b, -GUARD.palm[1]),
    );
    wrist = mix(at, wrist, counter);
  }
  const back = backOf(wrist);
  // The left hand's back is its local -x (hands()), its fingers -y.
  const hand = frame(mix([0, 0, 0], back, -1), fing);
  const held = { ...q, rot: q.rot.slice() };
  reach(held, solve(held), J.ARM_L, wrist, turn(GUARD.pole));
  // The forearm's turn about itself half the hand's, as a forearm's twist goes (wield()).
  const fore = unit(REST[J.HAND_L]);
  let s = solve(held);
  const t = twist(mul(inv(s.rot[J.FOREARM_L]), hand), fore);
  held.rot[J.FOREARM_L] = mul(held.rot[J.FOREARM_L], axis(fore, t / 2));
  s = solve(held);
  held.rot[J.HAND_L] = mul(inv(s.rot[J.FOREARM_L]), hand);
  for (const j of [J.ARM_L - 1, J.ARM_L, J.ARM_L + 1, J.ARM_L + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], take);
  }
  // The fingers flexing a little now and then, at rates of their own.
  const c = stride.clock;
  const [mean, [a1, f1, p1], [a2, f2, p2]] = FLEXING.curl;
  const flex = mean + a1 * Math.sin(TAU * f1 * c + p1) + a2 * Math.sin(TAU * f2 * c + p2);
  const [[, g1, q1], [b2, g2]] = FLEXING.fan;
  const fan = Math.sin(TAU * g1 * c + q1) + b2 * Math.sin(TAU * g2 * c);
  return [GUARD.curl + FLEX.curl * flex, GUARD.spread + FLEX.spread * fan];
};
