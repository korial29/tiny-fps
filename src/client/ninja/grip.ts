// The ninja's own hold of his thrown weapons in first person (the user, 2026-12-03, after a video of
// a knife held low): the fist low in the lower right of the view, the back of the hand and the
// knuckles toward the eye, the forearm coming in from the lower right corner on the hand's line
// (a straight wrist). The kunai and the bo-shuriken lie across the bottom of the view, out of the
// fist toward its left and a little forward; the shuriken is pinched flat between the thumb and
// the index, half of it past the hand.
//
// With the back of a right hand to the eye the blade can only point left out of the thumb's side
// of the fist: out of the little finger's (an ice-pick grip) it would need the wrist bent past
// what it bends. The others see the ninja's throws as throw.ts MOTIONS have them; his own view
// plays OWN, which start from this hold and end on the arm out ahead, the hand open.
import { wield } from '../body/wield';
import { cross } from '../body/fingers';
import { FIST } from '../body/reach';
import { add, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve, turn as spin } from '../rig';
import type { Pose, Quat } from '../rig';
import { AT, PACE, THROWN } from './throw';
import type { Motion } from './throw';
import { BREATH_HZ } from '../body/idle';
import { TAU } from '../../shared/physics';
import { swayOf } from './view';
import type { Stride } from './view';

/** A hold in camera space (right, up, forward from the eye, m): where the fist closes, the fingers' way from the wrist and the handle's way out of the fist. */
export interface Hold {
  at: Vec3;
  /** The fingers' way from the wrist: the forearm runs on it. */
  fing: Vec3;
  /** The handle's way through the fist, toward the thumb's side: the blade's (wield()'s `g`). */
  g: Vec3;
  /** How closed the fingers are (hands()' curl). */
  curl: number;
}

/** The fingers up, left and forward, the back of the hand turned to the eye. */
const FING = unit([-0.45, 0.63, 0.63]);

/**
 * How far the handle leans across the fist toward the fingertips, radians: further than a gun's
 * grip (0.55, wield()), so that the forearm runs out to the right under the blade's line rather
 * than back toward the eye, and the right wrist stays in view for the left palm to rest on.
 */
export const LEAN = 0.8;
const [SL, CL] = [Math.sin(LEAN), Math.cos(LEAN)];

/** The holds, by the weapon thrown. */
export const HOLDS: Record<number, Hold> = {
  // The kunai across the bottom of the view, its point left and a little forward.
  [THROWN.KUNAI]: {
    at: [-0.01, -0.175, 0.38],
    fing: FING,
    g: unit([-0.98, -0.06, 0.12]),
    curl: 0.92,
  },
  // The bo-shuriken the same, fanned, a little more forward.
  [THROWN.SPIKES]: {
    at: [-0.01, -0.175, 0.38],
    fing: FING,
    g: unit([-0.95, -0.06, 0.3]),
    curl: 0.88,
  },
  // The shuriken pinched: the hand a little more open.
  [THROWN.SHURIKEN]: {
    at: [-0.01, -0.175, 0.38],
    fing: FING,
    g: unit([-0.98, -0.06, 0.12]),
    curl: 0.7,
  },
};
HOLDS[THROWN.SMOKE] = HOLDS[THROWN.KUNAI];

/** The weapon of `kind` in the right hand at `pos` turned by `q`: where it is held and its axes [right, up, forward], forward its point. */
export const gripOf = (kind: number, pos: Vec3, q: Quat): [Vec3, [Vec3, Vec3, Vec3]] => {
  const [back, fing, th] = [spin(q, [1, 0, 0]), spin(q, [0, -1, 0]), spin(q, [0, 0, -1])];
  // In the fist: 7.8 cm along the fingers from the wrist and 2.2 cm toward the palm (FIST).
  let at = add(add(pos, mix([0, 0, 0], fing, 0.078)), mix([0, 0, 0], back, -0.022));
  // Out of the thumb's side, leaning toward the fingertips.
  const f = unit(add(mix([0, 0, 0], th, CL), mix([0, 0, 0], fing, SL)));
  // The flat of the blade (and the shuriken's face) to the back of the hand.
  const up = unit(sub(back, mix([0, 0, 0], f, dot(back, f))));
  if (kind == THROWN.SHURIKEN) {
    // Pinched on the thumb's side, half of it behind the fist: heldNinja() lifts it 3 cm off the
    // back of the hand and 5 cm toward the thumb, as in the gun's grip.
    at = add(add(at, mix([0, 0, 0], f, -0.01)), mix([0, 0, 0], back, -0.045));
  } else if (kind == THROWN.SPIKES) {
    // The spikes' binding in the fist, their steel out of it.
    at = add(at, mix([0, 0, 0], f, 0.025));
  }
  return [at, [cross(f, up), up, f]];
};

/**
 * How the fist floats in its hold (the user, 2026-12-03: human, never still): the breath and drift
 * of idle() and the stride's sway (swayOf()), with a faint tremor of the strain of holding it
 * (strain() at this effort): a millimetre or two, a quarter of a degree.
 */
export const FLOAT = 0.3;

/**
 * The hands' life at rest (the user, 2026-12-03: more human), on top of swayOf()'s: a breath every
 * four seconds (BREATH_HZ) lifting the fists 3.5 mm either way and rolling them forward with it; a
 * slow drift side to side, 5 mm either way at 0.1 Hz; a shift of the weight now and then (a sine
 * cubed, so it dwells and then goes); the wrist turning the blade a few degrees out of step with
 * them. Rates that share no common beat, so the eye catches no loop. `still` fades it as he walks.
 */
export const LIFE = {
  breath: 0.0035,
  nod: 0.03,
  drift: 0.005,
  shift: [0.004, -0.002] as [number, number],
  yaw: 0.045,
  roll: 0.035,
  /** The stride's sway on the hands, against the yumi's (SWAY). */
  stride: 1.25,
};

/** The fists' life at `clock` (s), `still` 0 walking to 1 standing: an offset in camera space and a turn of the hand's directions. */
export const lifeOf = (clock: number, still: number) => {
  const breath = Math.sin(TAU * BREATH_HZ * clock);
  const drift = Math.sin(TAU * 0.1 * clock + 0.9) + 0.35 * Math.sin(TAU * 0.157 * clock + 2.3);
  const shift = Math.sin(TAU * 0.037 * clock + 0.4) ** 3;
  const off: Vec3 = [
    (LIFE.drift * drift + LIFE.shift[0] * shift) * still,
    (LIFE.breath * breath + LIFE.shift[1] * Math.abs(shift)) * still,
    0.4 * LIFE.breath * breath * still,
  ];
  const yaw =
    LIFE.yaw * (Math.sin(TAU * 0.13 * clock + 1.1) + 0.4 * Math.sin(TAU * 0.29 * clock)) * still;
  const roll = LIFE.roll * (Math.sin(TAU * 0.083 * clock + 2.7) + 0.5 * breath) * still;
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
 * The way the hand comes up into its hold as it is taken (`take` 0 to 1): bowed out to the right,
 * down and back at its middle, so it swings in rather than slides; the wrist trails, the fingers
 * down, and catches up at the end.
 */
export const TAKE = { bow: [0.05, -0.04, -0.03] as Vec3, wrist: [0, -0.5, -0.3] as Vec3 };

/**
 * The settle of the hand back in its hold after a throw: a dip that overshoots the hold and dies
 * away (metres in camera space at its start, its rate in radians a second and its decay a second).
 */
export const SETTLE = { by: [0.006, -0.014, 0.008] as Vec3, rate: 13, decay: 6 };

/**
 * The settle's offset `since` seconds after the click of a throw of `kind` (0 once it has died
 * away): from two thirds of the way back, as the hand lands on its hold.
 */
export const settleOf = (kind: number, since: number): Vec3 => {
  const m = OWN[kind];
  const t = m ? since - (m.out[0] + (2 / 3) * (m.out[1] - m.out[0])) : -1;
  if (t <= 0 || t > 1.5) {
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
  if (!h || take < 0.002) {
    return 0;
  }
  const { off: o0, spin: s0 } = swayOf({ ...stride, amp: stride.amp * LIFE.stride }, 0, FLOAT);
  const life = lifeOf(stride.clock, 1 - Math.min(1, stride.amp * 4));
  const off = add(o0, life.off);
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
    turn([0.6, -1, -0.3]),
    turn(sway(fing)),
    FIST,
    [SL, CL],
  );
  for (const j of [J.ARM_R - 1, J.ARM_R, J.ARM_R + 1, J.ARM_R + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], take);
  }
  return h.curl;
};

/** How far out the fingers fan as the hand opens at the end of a throw (hands()' spread). */
export const OPEN_SPREAD = 2.2;
/** How closed the open hand is. */
export const OPEN_CURL = 0.08;

const K = HOLDS[THROWN.KUNAI];
const P = HOLDS[THROWN.SPIKES];
const R = HOLDS[THROWN.SHURIKEN];
/** The handle's way as a throw goes: up and forward as a gun's grip (throwArm()'s). */
const UP: Vec3 = unit([0, 1, 1]);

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
      [0, R.at, [0.6, -1, -0.3], R.g],
      [0.06, [-0.06, -0.165, 0.35], [0.6, -1, -0.1], unit([-0.8, -0.3, 0.2]), PACE.IN],
      [0.11, [-0.13, -0.15, 0.3], [0.6, -1, 0], unit([-0.6, -0.5, -0.4]), PACE.OUT],
      [0.135, [-0.135, -0.147, 0.295], [0.6, -1, 0], unit([-0.58, -0.5, -0.45])],
      [AT.SHURIKEN, [0.05, -0.14, 0.46], [1, -0.6, 0], unit([0.2, 0.3, 1]), PACE.IN],
      [0.25, [0.19, -0.14, 0.55], [1, -0.6, -0.3], UP, PACE.OUT],
      [0.32, [0.2, -0.16, 0.52], [1, -0.6, -0.3], UP],
    ],
    in: 0.001,
    out: [0.32, 0.74],
    release: AT.SHURIKEN,
    fade: 0.03,
  },
  // A short snap: gathered up beside the ear and held, then forward, the volley leaving as it goes
  // out ahead.
  [THROWN.SPIKES]: {
    keys: [
      [0, P.at, [0.6, -1, -0.3], P.g],
      [0.08, [0.09, -0.13, 0.31], [0.7, -0.4, -0.4], unit([-0.3, 0.8, 0.2]), PACE.IN],
      [0.15, [0.19, -0.04, 0.22], [0.8, 0.2, -0.4], unit([0.1, 1, -0.3]), PACE.OUT],
      [0.18, [0.195, -0.03, 0.21], [0.8, 0.2, -0.4], unit([0.1, 1, -0.35])],
      [AT.SPIKES, [0.13, -0.07, 0.48], [0.8, -0.3, -0.4], UP, PACE.IN],
      [0.33, [0.08, -0.15, 0.6], [0.8, -0.6, -0.3], UP, PACE.OUT],
      [0.4, [0.075, -0.17, 0.575], [0.8, -0.6, -0.3], UP],
    ],
    in: 0.001,
    out: [0.4, 0.84],
    release: AT.SPIKES,
    fade: 0.03,
  },
  // The full overhand: gathered up and back beside the ear, in view at its right edge, held a
  // moment, whipped forward over the shoulder, followed through down and ahead.
  [THROWN.KUNAI]: {
    keys: [
      [0, K.at, [0.6, -1, -0.3], K.g],
      [0.09, [0.1, -0.13, 0.32], [0.7, -0.4, -0.4], unit([-0.5, 0.8, 0.1]), PACE.IN],
      [0.17, [0.2, -0.02, 0.25], [0.7, 0.2, -0.5], unit([-0.1, 0.8, -0.6]), PACE.OUT],
      [0.205, [0.203, -0.008, 0.24], [0.7, 0.2, -0.5], unit([-0.1, 0.77, -0.63])],
      [AT.KUNAI, [0.12, -0.04, 0.5], [0.8, -0.2, -0.4], unit([0, 0.5, 1]), PACE.IN],
      [0.35, [0.03, -0.19, 0.57], [0.8, -0.4, -0.4], unit([-0.2, 0.15, 1]), PACE.OUT],
      [0.43, [0.03, -0.205, 0.55], [0.8, -0.4, -0.4], unit([-0.2, 0.1, 1])],
    ],
    in: 0.001,
    out: [0.43, 0.95],
    release: AT.KUNAI,
    fade: 0.04,
  },
  // The smoke bomb tossed underhand: swung back low by the hip and held, then up before the chest,
  // out ahead.
  [THROWN.SMOKE]: {
    keys: [
      [0, K.at, [0.6, -1, -0.3], K.g],
      [0.1, [0.12, -0.32, 0.28], [0.5, -0.6, -0.6], unit([0, 0.6, 1]), PACE.IN],
      [0.18, [0.21, -0.48, 0.04], [0.4, -0.2, -1], unit([0, 0.3, 1]), PACE.OUT],
      [0.215, [0.215, -0.49, 0.03], [0.4, -0.2, -1], unit([0, 0.3, 1])],
      [AT.SMOKE, [0.08, -0.17, 0.44], [0.6, -1, -0.2], UP, PACE.IN],
      [0.38, [0.05, -0.07, 0.55], [0.6, -1, -0.2], UP, PACE.OUT],
      [0.47, [0.05, -0.085, 0.53], [0.6, -1, -0.2], UP],
    ],
    in: 0.001,
    out: [0.47, 0.98],
    release: AT.SMOKE,
    fade: 0.04,
  },
};

/** How open the hand is through a throw of `m` at `t` seconds: from the release until it comes back. */
export const openOf = (m: Motion, t: number): number => {
  const e = (x: number) => x * x * (3 - 2 * x);
  const c = (x: number) => Math.min(1, Math.max(0, x));
  return e(c((t - m.release) / 0.04)) * (1 - e(c((t - m.out[0]) / (m.out[1] - m.out[0]))));
};
