// The ninja's own hold of his thrown weapons in first person (the user, 2026-12-03, after a video of
// a knife held low): the fist low in the lower right of the view, the back of the hand and the
// knuckles toward the eye, the forearm coming in from the lower right corner on the hand's line
// (a straight wrist). The shuriken is pinched flat between the thumb and the index, half of it past
// the hand; a bomb lies in a hand turned palm up (bomb/motions.ts).
//
// With the back of a right hand to the eye the blade can only point left out of the thumb's side
// of the fist: out of the little finger's (an ice-pick grip) it would need the wrist bent past
// what it bends. The others see the ninja's throws as throw.ts MOTIONS have them; his own view
// plays OWN, which start from this hold and end on the arm out ahead, the hand open.
import { wield } from '../body/wield';
import { FIST } from '../body/reach';
import { add, aim, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve, turn as spin } from '../rig';
import type { Pose, Quat } from '../rig';
import { BALL, FUSE_OUT, HOLD, OWN as BOMBS } from './bomb/motions';
import { AT } from './motion';
import type { Key, Motion } from './motion';
import { THROWN } from './wind';
import { BREATH_HZ } from '../body/idle';
import { TAU } from '../../shared/physics';
import { swayOf } from './view';
import type { Stride } from './view';
import {
  CLOSING,
  ELBOW,
  FING_WAY,
  FLOAT,
  HEFT,
  IN_FIST,
  LEAN,
  LIFE,
  OPENING,
  PINCH,
  SETTLE,
  SETTLE_FROM,
  SETTLE_SPAN,
  TAKE,
  UNTAKEN,
  WALK_STILL,
  PINCHED_AT,
  PINCHED_G,
  PINCHED_CURL,
  WAVES_DRIFT,
  WAVES_DRIFT2,
  WAVES_SHIFT,
  WAVES_YAW,
  WAVES_YAW2,
  WAVES_ROLL,
  WAVES_FORWARD,
  WAVES_ROLL_BREATH,
  FLICK_IN,
  FLICK_KEYS,
  FLICK_OUT,
  FLICK_FADE,
} from './data/grip';

export { FLOAT, LEAN, LIFE, OPEN_CURL, OPEN_SPREAD, SETTLE, TAKE } from './data/grip';

/** A hold in camera space (right, up, forward from the eye, m): where the fist closes, the fingers' way from the wrist and the handle's way out of the fist. */
export interface Hold {
  at: Vec3;
  /** The fingers' way from the wrist: the forearm runs on it. */
  fing: Vec3;
  /** The handle's way through the fist, toward the thumb's side: the blade's (wield()'s `g`). */
  g: Vec3;
  /** How closed the fingers are (hands()' curl). */
  curl: number;
  /** A hand round a ball: its middle from the wrist (BALL.at), `g` the thumb's way. A fist when left out. */
  ball?: [number, number];
}

const [SL, CL] = [Math.sin(LEAN), Math.cos(LEAN)];
const FING = unit(FING_WAY);

/** The holds, by the weapon thrown. */
export const HOLDS: Record<number, Hold> = {
  [THROWN.BOMB]: { ...HOLD, curl: BALL.curl, ball: BALL.at },
  // The shuriken pinched: the hand a little more open.
  [THROWN.SHURIKEN]: { at: PINCHED_AT, fing: FING, g: unit(PINCHED_G), curl: PINCHED_CURL },
};
HOLDS[THROWN.SMOKE] = HOLDS[THROWN.BOMB];

type Axes = [Vec3, Vec3, Vec3];

/** The weapon of `kind` in the right hand at `pos` turned by `q`: where it is held and its axes [right, up, forward], forward its point. */
export const gripOf = (kind: number, pos: Vec3, q: Quat): [Vec3, Axes] => {
  const [back, fing, th] = [spin(q, [1, 0, 0]), spin(q, [0, -1, 0]), spin(q, [0, 0, -1])];
  if (kind == THROWN.BOMB || kind == THROWN.SMOKE) {
    // In the palm, the fuse where no finger is.
    const c = add(add(pos, mix([0, 0, 0], fing, BALL.at[0])), mix([0, 0, 0], back, -BALL.at[1]));
    const u = unit(
      [0, 1, 2].map(
        i => -back[i] * FUSE_OUT.palm + th[i] * FUSE_OUT.thumb + fing[i] * FUSE_OUT.fing,
      ) as Vec3,
    );
    const [r, b] = aim(u, th);
    return [c, [r, u, mix([0, 0, 0], b, -1)]];
  }
  // In the fist: 7.8 cm along the fingers from the wrist and 2.2 cm toward the palm (FIST).
  let at = add(add(pos, mix([0, 0, 0], fing, IN_FIST[0])), mix([0, 0, 0], back, IN_FIST[1]));
  // Out of the thumb's side, leaning toward the fingertips.
  const f = unit(add(mix([0, 0, 0], th, CL), mix([0, 0, 0], fing, SL)));
  // The flat of the blade (and the shuriken's face) to the back of the hand.
  const up = unit(sub(back, mix([0, 0, 0], f, dot(back, f))));
  if (kind == THROWN.SHURIKEN) {
    // Pinched on the thumb's side, half of it behind the fist: heldNinja() lifts it 3 cm off the
    // back of the hand and 5 cm toward the thumb, as in the gun's grip.
    at = add(add(at, mix([0, 0, 0], f, PINCH[0])), mix([0, 0, 0], back, PINCH[1]));
  }
  return [at, [cross(f, up), up, f]];
};

/** The fists' life at `clock` (s), `still` 0 walking to 1 standing: an offset in camera space and a turn of the hand's directions. */
export const lifeOf = (clock: number, still: number) => {
  const breath = Math.sin(TAU * BREATH_HZ * clock);
  const [d1, d2, sh] = [WAVES_DRIFT, WAVES_DRIFT2, WAVES_SHIFT];
  const drift =
    Math.sin(TAU * d1[0] * clock + d1[1]) + d2[0] * Math.sin(TAU * d2[1] * clock + d2[2]);
  const shift = Math.sin(TAU * sh[0] * clock + sh[1]) ** 3;
  const off: Vec3 = [
    (LIFE.drift * drift + LIFE.shift[0] * shift) * still,
    (LIFE.breath * breath + LIFE.shift[1] * Math.abs(shift)) * still,
    WAVES_FORWARD * LIFE.breath * breath * still,
  ];
  const [y1, y2, r1] = [WAVES_YAW, WAVES_YAW2, WAVES_ROLL];
  const yaw =
    LIFE.yaw *
    (Math.sin(TAU * y1[0] * clock + y1[1]) + y2[0] * Math.sin(TAU * y2[1] * clock)) *
    still;
  const roll =
    LIFE.roll * (Math.sin(TAU * r1[0] * clock + r1[1]) + WAVES_ROLL_BREATH * breath) * still;
  const nod = LIFE.nod * breath * still;
  const [cy, sy, cr, sr, cn, sn] = [yaw, roll, nod].flatMap(a => [Math.cos(a), Math.sin(a)]);
  /** A camera-space direction turned by the yaw (about up), the roll (about the look), the nod. */
  const spin = ([x, y, z]: Vec3): Vec3 => {
    const [x1, z1] = [x * cy + z * sy, -x * sy + z * cy];
    const [x2, y1] = [x1 * cr - y * sr, x1 * sr + y * cr];
    return [x2, y1 * cn - z1 * sn, y1 * sn + z1 * cn];
  };
  return { off, spin };
};

/**
 * The settle's offset `since` seconds after the click of a throw of `kind` (0 once it has died
 * away): from two thirds of the way back, as the hand lands on its hold.
 */
export const settleOf = (kind: number, since: number): Vec3 => {
  const m = OWN[kind];
  const t = m ? since - (m.out[0] + SETTLE_FROM * (m.out[1] - m.out[0])) : -1;
  if (t <= 0 || t > SETTLE_SPAN) {
    return [0, 0, 0];
  }
  return mix([0, 0, 0], SETTLE.by, Math.exp(-SETTLE.decay * t) * Math.sin(SETTLE.rate * t));
};

/**
 * Puts the right arm of `q`, `take` of the way, on the hold of `kind`, for an eye at `eye` whose
 * camera space `turn` maps to the world; it floats with `stride` and settles `since` seconds after
 * the last throw. Returns how closed the hand is.
 */
export const gripArm = (
  q: Pose,
  kind: number,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  take: number,
  stride: Stride = { phase: 0, amp: 0, clock: 0 },
  since = Infinity,
): number => {
  const h = HOLDS[kind];
  if (!h || take < UNTAKEN) {
    return 0;
  }
  const { off: o0, spin: s0 } = swayOf({ ...stride, amp: stride.amp * LIFE.stride }, 0, FLOAT);
  const life = lifeOf(stride.clock, 1 - Math.min(1, stride.amp * WALK_STILL));
  // A bomb weighs on the hand: it sways further.
  const off = add(o0, mix([0, 0, 0], life.off, h.ball ? HEFT : 1));
  const sway = (v: Vec3) => life.spin(s0(v));
  const bow = Math.sin(Math.PI * take);
  const at = add(
    eye,
    turn(add(add(h.at, off), add(mix([0, 0, 0], TAKE.bow, bow), settleOf(kind, since)))),
  );
  const fing = unit(add(h.fing, mix([0, 0, 0], TAKE.wrist, (1 - take) ** 2)));
  const held = { ...q, rot: q.rot.slice() };
  // The elbow down and out to the right, on the forearm's line from the wrist.
  wield(
    held,
    solve(held),
    J.ARM_R,
    at,
    turn(sway(h.g)),
    turn(ELBOW),
    turn(sway(fing)),
    h.ball ?? FIST,
    h.ball ? [0, 1] : [SL, CL],
  );
  for (const j of [J.ARM_R - 1, J.ARM_R, J.ARM_R + 1, J.ARM_R + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], take);
  }
  return h.curl;
};

const R = HOLDS[THROWN.SHURIKEN];
/**
 * The own view's throws (the user, 2026-12-03: natural and human), from the click: each starts on
 * its hold, draws back out of the view or across it (the anticipation, easing in), whips through
 * the release at the end of the wind-up (throw.ts AT, the fastest of it), follows through out ahead
 * slowing down, the hand open, pauses there a moment, then goes back to the hold unhurried and
 * settles (settleOf()). Keys carry the handle's way (camera space) and the pace of each leg.
 */
export const OWN: Record<number, Motion> = {
  // The flat backhand flick: gathered in before the left of the chest, the wrist cocked back and
  // held a moment, then flicked out ahead and to the right.
  [THROWN.SHURIKEN]: {
    keys: [
      [0, R.at, ELBOW, R.g],
      ...FLICK_KEYS.map(([t, at, pole, g, ...pace]): Key => [t, at, pole, unit(g), ...pace]),
    ],
    in: FLICK_IN,
    out: FLICK_OUT,
    release: AT.SHURIKEN,
    fade: FLICK_FADE,
  },
  [THROWN.BOMB]: BOMBS.BOMB,
  [THROWN.SMOKE]: BOMBS.SMOKE,
};

/** How open the hand is through a throw of `m` at `t` seconds: from the release until it comes back. */
export const openOf = (m: Motion, t: number): number => {
  const e = (x: number) => x * x * (3 - 2 * x);
  const c = (x: number) => Math.min(1, Math.max(0, x));
  // Closed on the next one as it takes it, or on its way back.
  const [from, to] = m.grab ? [m.grab - CLOSING, m.grab] : m.out;
  return e(c((t - m.release) / OPENING)) * (1 - e(c((t - from) / (to - from))));
};
