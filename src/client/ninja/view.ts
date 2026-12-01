// The ninja's yumi in his own first-person view (the user, 2026-12-01; held as Thief 3's bow, the
// user, same day): in the left hand right of the middle and low, its upper limb canted to the
// right, the arrow nocked and its head forward. As he draws, the bow comes up to arm's length and
// the right hand pulls the string to the anchor under his jaw, the arrow running from the lower
// right toward the middle of the view; a bead on a bar off the left of the grip (the sight) then
// sits on the look. Let go, the string snaps, the right hand flies back and the bow tips forward;
// then the hand fetches the next arrow from over the right shoulder and nocks it.
import { NOCK_TICKS } from '../../shared/ninja/constants';
import { TAU } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { idle } from '../body/idle';
import { wield } from '../body/wield';
import { ease, span } from '../gun';
import { add, dot, mix, sub, unit } from '../mesh';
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
  /** The anchor, where the full draw brings the nock: under the jaw, a little right of the eye. */
  anchor: [0.06, -0.12, -0.01] as Vec3,
  /** How far the grip is from the anchor along the arrow, raised: the left arm's length. */
  reach: 0.64,
  /** At rest: the grip low on the right, the arrow forward and a little down, canted further. */
  low: [0.13, -0.2, 0.5] as Vec3,
  lowFwd: [0.02, -0.1, 1] as Vec3,
  lowUp: [0.8, 1, 0] as Vec3,
  /** Raised, the upper limb canted to the right. */
  cant: [0.5, 1, 0] as Vec3,
  /** Where the right hand flies after the loose (from the anchor), and the quiver over the shoulder. */
  fly: [0.1, 0.04, -0.08] as Vec3,
  quiver: [0.2, 0.14, -0.3] as Vec3,
  /** How far the bow tips forward on the loose (rad), and how it drops (down and out to the right). */
  tip: 0.6,
  drop: [0.03, -0.05, 0] as Vec3,
  /** Where the right hand brings the next arrow in, low on the right, and the arrow's heading there. */
  bring: [0.2, -0.15, 0.34] as Vec3,
  bringFwd: [-0.25, 0.12, 1] as Vec3,
  /** The right hand's pinch from the nock: below and right of it, the fingers hooked up on the string. */
  pinch: [0.03, -0.035, 0] as Vec3,
  /** How far ahead the look's end is when the sight is set (m): it sits on the look beyond that. */
  zero: 30,
};

/** Where the holder is in his stride: its phase (0 to 1 a stride), its size and the body's clock. */
export interface Stride {
  phase: number;
  amp: number;
  clock: number;
}

/**
 * How the yumi moves with the stride (the user, 2026-12-01: it kept still walking and running), at
 * an amp of 1, low in the hand: metres across with each stride and down with each step, metres
 * forward, and a roll and a nod (rad). Raised, it keeps RAISED of that: the arms hold it steady.
 */
export const SWAY = { across: 0.03, down: 0.025, ahead: 0.012, roll: 0.1, nod: 0.06, raised: 0.35 };

/**
 * The yumi's sway in camera space for `stride`, raised `k` of the way: its offset, and a function
 * that turns a camera-space direction by its roll and nod. Standing still it breathes (idle()).
 */
export const swayOf = (stride: Stride, k: number) => {
  const a = stride.amp * (1 - (1 - SWAY.raised) * k);
  const [s, c, c2] = [1, 1, 2].map((n, i) => (i ? Math.cos : Math.sin)(n * TAU * stride.phase));
  const rest = idle(stride.clock, 1 - Math.min(1, stride.amp * 4));
  // Across once a stride, as the hips carry it from foot to foot; down at each footfall.
  const off: Vec3 = [
    SWAY.across * a * s + rest.at[0],
    -SWAY.down * a * (1 - c2) * 0.5 + rest.at[1],
    SWAY.ahead * a * c,
  ];
  const roll = -SWAY.roll * a * s + rest.roll;
  const nod = SWAY.nod * a * c2 + rest.nose;
  const [rc, rs, nc, ns] = [Math.cos(roll), Math.sin(roll), Math.cos(nod), Math.sin(nod)];
  // Rolled about the look, then nodded about the camera's right.
  const spin = ([x, y, z]: Vec3): Vec3 => {
    const [x1, y1] = [x * rc - y * rs, x * rs + y * rc];
    return [x1, y1 * nc - z * ns, y1 * ns + z * nc];
  };
  return { off, spin };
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
 * The sight's bead in the bow's own frame (x right, y up, -z forward from the grip): where the look
 * crosses the grip's plane with the bow raised and the look's end VIEW.zero ahead.
 */
export const SIGHT: Vec3 = (() => {
  const aim = unit(sub([0, 0, VIEW.zero], VIEW.anchor));
  const [x, u, f] = frameOf(aim, VIEW.cant);
  const grip = at(at(VIEW.anchor, aim, VIEW.reach), u, -YUMI.nock);
  const d = sub([0, 0, grip[2]], grip);
  return [dot(d, x), dot(d, u), -dot(d, f)];
})();

/**
 * Poses both arms of `q` on the yumi as `me` holds it, `take` of the way (the gun's share of the
 * right hand, Body's `hold`), for an eye at `eye` whose camera space `turn` maps to the world;
 * `target` is the look's end in camera space, `loosed` the seconds since the last arrow left.
 * Closes the hands in `curls` (left, right). It sways with `stride` about the grip.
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
  stride: Stride = { phase: 0, amp: 0, clock: 0 },
): BowView => {
  const charge = me.charge ?? 0;
  const draw = drawn(charge);
  // Up as soon as he draws; after a loose it stays up a moment, then comes down.
  const k = ease(Math.max(raise(0, charge), 1 - span(loosed, 0.2, 0.6)));
  const aim = unit(sub(target, VIEW.anchor));
  // The loose: the bow drops a little toward the middle and comes back.
  const drop = ease(span(loosed, 0, 0.06)) * (1 - ease(span(loosed, 0.25, 0.55)));
  const [bx, u0, f0] = frameOf(mix(VIEW.lowFwd, aim, k), mix(VIEW.lowUp, VIEW.cant, k));
  // Raised, the grip sits the nock's height below the arrow, so that the drawn nock is on the anchor.
  const raised = at(at(VIEW.anchor, aim, VIEW.reach), u0, -YUMI.nock);
  const grip = at(mix(VIEW.low, raised, k), VIEW.drop, drop);
  // The stride's sway: a camera-space point turned about the grip and moved; a direction turned.
  const { off, spin } = swayOf(stride, k);
  const P = (v: Vec3) => add(add(grip, spin(sub(v, grip))), off);
  const W = (v: Vec3) => add(eye, turn(P(v)));
  const T = (v: Vec3) => turn(spin(v));
  // The loose: the upper limb tips forward about the grip and back.
  const a = VIEW.tip * ease(span(loosed, 0, 0.04)) * (1 - ease(span(loosed, 0.05, 0.3)));
  const bu = add(at([0, 0, 0], u0, Math.cos(a)), at([0, 0, 0], f0, Math.sin(a)));
  const bf = sub(at([0, 0, 0], f0, Math.cos(a)), at([0, 0, 0], u0, Math.sin(a)));
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()).
  const back = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
  const nock = add(at(grip, bf, -back), at([0, 0, 0], bu, YUMI.nock));
  // The right hand: on the string; thrown back off the anchor by the loose; over the shoulder for
  // the next arrow, then in with it from the lower right, and it lays it on the string.
  const thrown = ease(span(loosed, 0, 0.04)) * (1 - ease(span(loosed, 0.25, 0.5)));
  const t = me.reload ? 1 - me.reload / NOCK_TICKS : 1;
  const fetch = ease(span(t, 0.1, 0.3));
  const bring = ease(span(t, 0.38, 0.62));
  const lay = ease(span(t, 0.68, 0.95));
  // Just after the loose the hand starts from the anchor, where the full draw had it, not the string.
  const from = loosed < 0.6 ? VIEW.anchor : nock;
  const pinch = mix(
    mix(mix(mix(from, add(VIEW.anchor, VIEW.fly), thrown), VIEW.quiver, fetch), VIEW.bring, bring),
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
          axes: frameOf(mix(VIEW.bringFwd, bf, me.mag ? 1 : lay), bu).map(T) as Hold['axes'],
        }
      : null;
  // The right hand leaves the bow with no arrow left to nock.
  const right = take * Math.max(+!!me.mag, +!!me.reload, 1 - span(loosed, 0.3, 0.5));
  const held = { ...q, rot: q.rot.slice() };
  const up = T(bu);
  // At arm's length the shoulder comes forward after the hand (wield()'s `far`).
  wield(
    held,
    solve(held),
    J.ARM_L,
    W(grip),
    up,
    T([-0.5, -1, -0.1 - 0.3 * k]),
    undefined,
    undefined,
    undefined,
    false,
    true,
  );
  wield(held, solve(held), J.ARM_R, W(hand), up, T([0.8, -0.5 + 0.2 * k, -0.6]));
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
    axes: [T(bx), up, T(bf)],
    arrow,
    tip: P(at(nock, bf, ARROW_LONG)),
    sight: SIGHT,
  };
};
