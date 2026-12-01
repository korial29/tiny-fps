// The ninja's yumi in his own first-person view (the user, 2026-12-01), as the others see it
// (pose.ts archer()): in the left hand, flat and low before him at rest, the right hand by the
// nock while an arrow is on the string; raised upright at arm's length as he draws, the right hand
// pulling the string back to his cheek, the arrow on the line of the look. Let go, the string
// snaps, the right hand flies back and the bow tips forward; then the hand fetches the next arrow
// from over the right shoulder and nocks it.
import { NOCK_TICKS } from '../../shared/ninja/constants';
import type { PlayerState } from '../../shared/types';
import { wield } from '../body/wield';
import { ease, span } from '../gun';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { ARROW_LONG, YUMI } from './arms';
import { drawn, frameOf, raise } from './pose';
import type { Hold } from './pose';

/** The yumi in view: its hold in the world, and its arrow's head in the camera's space. */
export interface BowView extends Hold {
  tip: Vec3;
}

/** Camera space (right, up, forward), metres from the eye. */
export const VIEW = {
  /** The right cheek, where the full draw brings the nock (just behind the eye, under it). */
  cheek: [-0.02, -0.13, -0.02] as Vec3,
  /** How far the grip is from the cheek along the arrow, raised: the left arm's length. */
  reach: 0.64,
  /** At rest: the grip low before him, the arrow forward and a little down, the upper limb left. */
  low: [-0.08, -0.23, 0.44] as Vec3,
  lowFwd: [0, -0.15, 1] as Vec3,
  lowUp: [-1, -0.08, 0] as Vec3,
  /** Raised, the upper limb canted a little to the left. */
  cant: [-0.35, 1, 0] as Vec3,
  /** Where the right hand flies after the loose (from the cheek), and the quiver over the shoulder. */
  fly: [0.1, 0.04, -0.08] as Vec3,
  quiver: [0.2, 0.14, -0.3] as Vec3,
  /** How far the bow tips forward on the loose (rad), and how it drops (toward the middle, down). */
  tip: 0.6,
  drop: [0.03, -0.05, 0] as Vec3,
  /** Where the right hand brings the next arrow in, low on the right, and the arrow's heading there. */
  bring: [0.2, -0.15, 0.34] as Vec3,
  bringFwd: [-0.25, 0.12, 1] as Vec3,
  /** The right hand's pinch from the nock: below and right of it, the fingers hooked up on the string. */
  pinch: [0.03, -0.035, 0] as Vec3,
};

/** Whether `p` holds the yumi: the ninja's gun slot, not his shuriken (`sided`). */
export const bowIn = (p: PlayerState) =>
  !p.down && !p.fists && !p.wield && !p.rifled && !p.railed && !p.sided && p.ammo >= 0;

const at = (o: Vec3, v: Vec3, k: number): Vec3 => [
  o[0] + v[0] * k,
  o[1] + v[1] * k,
  o[2] + v[2] * k,
];

/**
 * Poses both arms of `q` on the yumi as `me` holds it, `take` of the way (the gun's share of the
 * right hand, Body's `hold`), for an eye at `eye` whose camera space `turn` maps to the world;
 * `target` is the look's end in camera space, `loosed` the seconds since the last arrow left.
 * Closes the hands in `curls` (left, right).
 */
export const bowView = (
  q: Pose,
  me: PlayerState,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  target: Vec3,
  take: number,
  loosed: number,
  curls: number[],
): BowView => {
  const W = (v: Vec3) => add(eye, turn(v));
  const charge = me.charge ?? 0;
  const draw = drawn(charge);
  // Up as soon as he draws; after a loose it stays up a moment, then comes down.
  const k = ease(Math.max(raise(0, charge), 1 - span(loosed, 0.2, 0.6)));
  const aim = unit(sub(target, VIEW.cheek));
  // The loose: the bow drops a little toward the middle and comes back.
  const drop = ease(span(loosed, 0, 0.06)) * (1 - ease(span(loosed, 0.25, 0.55)));
  const grip = at(mix(VIEW.low, at(VIEW.cheek, aim, VIEW.reach), k), VIEW.drop, drop);
  const [bx, u0, f0] = frameOf(mix(VIEW.lowFwd, aim, k), mix(VIEW.lowUp, VIEW.cant, k));
  // The loose: the upper limb tips forward about the grip and back.
  const a = VIEW.tip * ease(span(loosed, 0, 0.04)) * (1 - ease(span(loosed, 0.05, 0.3)));
  const bu = add(at([0, 0, 0], u0, Math.cos(a)), at([0, 0, 0], f0, Math.sin(a)));
  const bf = sub(at([0, 0, 0], f0, Math.cos(a)), at([0, 0, 0], u0, Math.sin(a)));
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()).
  const back = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
  const nock = add(at(grip, bf, -back), at([0, 0, 0], bu, 0.02));
  // The right hand: on the string; thrown back off the cheek by the loose; over the shoulder for
  // the next arrow, then in with it from the lower right, and it lays it on the string.
  const thrown = ease(span(loosed, 0, 0.04)) * (1 - ease(span(loosed, 0.25, 0.5)));
  const t = me.reload ? 1 - me.reload / NOCK_TICKS : 1;
  const fetch = ease(span(t, 0.1, 0.3));
  const bring = ease(span(t, 0.38, 0.62));
  const lay = ease(span(t, 0.68, 0.95));
  // Just after the loose the hand starts from the cheek, where the full draw had it, not the string.
  const from = loosed < 0.6 ? VIEW.cheek : nock;
  const pinch = mix(
    mix(mix(mix(from, add(VIEW.cheek, VIEW.fly), thrown), VIEW.quiver, fetch), VIEW.bring, bring),
    nock,
    lay,
  );
  // The hand itself hooks the string from below and to the right, out of the middle of the view.
  const hand = add(pinch, at([0, 0, 0], VIEW.pinch, 1 - thrown * (1 - fetch)));
  // The arrow: on the string once nocked; in the hand from the quiver until then.
  const carried = me.reload && t > 0.3;
  const arrow =
    me.mag || carried
      ? {
          at: W(pinch),
          axes: frameOf(mix(VIEW.bringFwd, bf, me.mag ? 1 : lay), bu).map(turn) as Hold['axes'],
        }
      : null;
  // The right hand leaves the bow with no arrow left to nock.
  const right = take * Math.max(+!!me.mag, +!!me.reload, 1 - span(loosed, 0.3, 0.5));
  const held = { ...q, rot: q.rot.slice() };
  const up = turn(bu);
  // At arm's length the shoulder comes forward after the hand (wield()'s `far`).
  wield(
    held,
    solve(held),
    J.ARM_L,
    W(grip),
    up,
    turn([-0.5, -1, -0.1 - 0.3 * k]),
    undefined,
    undefined,
    undefined,
    false,
    true,
  );
  wield(held, solve(held), J.ARM_R, W(hand), up, turn([0.8, -0.5 + 0.2 * k, -0.6]));
  for (const [arm, w] of [
    [J.ARM_L, take],
    [J.ARM_R, right],
  ]) {
    for (const j of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(q.rot[j], held.rot[j], w);
    }
  }
  // The left fist round the grip, the right fingers hooked on the string.
  curls[0] += (0.95 - curls[0]) * take;
  curls[1] += (0.6 - curls[1]) * right;
  return {
    at: W(grip),
    axes: [turn(bx), up, turn(bf)],
    arrow,
    tip: at(nock, bf, ARROW_LONG),
  };
};
