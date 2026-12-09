// The wall-run's stride in third person (clip/wallrun.ts): its row for the move (laid like the
// others in build.ts), the pelvis's and the chest's turn with each step, and the feet and the
// wall-side hand on the wall by IK (reach.ts). For a wall on the right; the left is its mirror.
// Visual only.
import {
  BOB,
  BRUSH,
  CLAW,
  ENTRY,
  KNEE,
  LET_GO,
  NEAR_LIFT,
  LEVEL,
  ELBOW,
  FINGERS,
  PLANT,
  PUMP,
  SOLE,
  STANCE,
  STANCE_SHARE,
  SWAY,
  SWING,
  TWIST,
  WALL_CADENCE,
  WALL_ROW,
} from '../clip/wallrun';
import { sample, tick } from '../clip/clip';
import { cross } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Quat } from '../rig';
import { span } from '../shape/ease';
import { TAU, X, Y, Z, clamp, ease, frame } from './maths';
import { MOVE } from './moves';
import type { State } from './state';
import { offWall } from './push';

/** A goal of reach.ts: the joint, its weight, where it goes, its bend's way, its turn; a hand's
 * back's way instead of that turn, the palm then laid flat with the fingers on the forearm's line. */
export type Goal = [number, number, Vec3, Vec3, Quat, Vec3?];

/** Strides a second along a wall at `v` m/s (WALL_CADENCE). */
export const wallCadence = (v: number) =>
  clamp(v / WALL_CADENCE[0], WALL_CADENCE[1], WALL_CADENCE[2]);

/** The share of the stride a foot stands on the wall at `v` m/s: still on it while it does. */
export const stanceOf = (v: number) =>
  clamp((2 * STANCE * wallCadence(v)) / Math.max(v, 0.1), STANCE_SHARE[0], STANCE_SHARE[1]);

/** 0 to 1 and back over the share `d` of the stride from `u` = 0: a smooth bump. */
const bump = (u: number, d: number) => (u < d ? Math.sin((Math.PI * u) / d) ** 2 : 0);

const brushed = [0, 0];
/**
 * The hand on the wall's side at the stride's phase `ph`, in the first person too
 * (body/pose-hands.ts): how much it is on the wall (from the far foot's landing over BRUSH[3] of
 * the stride, 0 to 1 and back) and where along it, metres ahead: ahead to behind while on it, as
 * the body passes it, forward again off it.
 */
export const brushOf = (ph: number): number[] => {
  const v = (ph + 0.5) % 1;
  brushed[0] = bump(v, BRUSH[3]);
  brushed[1] =
    v < BRUSH[3]
      ? BRUSH[1] * Math.cos((Math.PI * v) / BRUSH[3])
      : -BRUSH[1] * Math.cos((Math.PI * (v - BRUSH[3])) / (1 - BRUSH[3]));
  return brushed;
};

/** One frame on: a foot meeting the wall starts the entry (ENTRY). */
export const wallOn = (me: State, wr: boolean, was: boolean, dt: number) => {
  if (wr && !was) {
    me.wallIn.t = 0;
  } else {
    tick(me.wallIn, dt);
  }
};

/** The pelvis's sway out from the wall at the stride's phase `u`, the stance's share `d` (SWAY). */
const swayOf = (u: number, d: number) => SWAY * Math.cos(Math.PI * (u - d / 2)) ** 2;

const entry = [0, 0];
const row = new Array<number>(14).fill(0);

/**
 * The move's row this frame for the wall on side `k` (MOVE.WALL_L or WALL_R): the pelvis bounces
 * on each step, the outer arm pumps against the legs, the lean out overshoots on the entry.
 */
export const wallRow = (me: State, k: number): number[] => {
  const d = stanceOf(me.v);
  const u = me.ph;
  for (let i = 0; i < 14; i++) {
    row[i] = WALL_ROW[i];
  }
  row[0] -= BOB * (bump(u, d) + bump((u + 0.5) % 1, d)) - BOB / 2;
  row[13] -= swayOf(u, d);
  sample(ENTRY, me.wallIn.t, entry);
  row[13] += entry[0];
  row[2] += entry[1];
  // The outer arm (the left, for a wall on the right) forward as the wall-side leg is.
  const c = Math.cos(TAU * (u - PUMP[2]));
  row[7] += PUMP[0] * c;
  row[8] += PUMP[1] * c;
  if (k == MOVE.WALL_L) {
    [row[3], row[5]] = [row[5], row[3]];
    [row[4], row[6]] = [row[6], row[4]];
    [row[7], row[9]] = [row[9], row[7]];
    [row[8], row[10]] = [row[10], row[8]];
    row[2] = -row[2];
    row[13] = -row[13];
  }
  return row;
};

/**
 * The pelvis turns with each step, the hip of the leg ahead forward, and the chest against it a
 * beat later; the head takes back most of the lean out (LEVEL), so that it looks along the run.
 * `w` the move's weight, `s` the wall's side.
 */
export const wallTwist = (me: State, w: number, s: number) => {
  const { rot } = me.out;
  const u = me.ph;
  // The wall-side leg ahead at its landing (u = 0): its hip forward, the pelvis turned away.
  const p = s * TWIST[0] * Math.cos(TAU * u) * w;
  const c = -s * TWIST[1] * Math.cos(TAU * (u - TWIST[2])) * w;
  rot[J.PELVIS] = mul(axis(Y, p), rot[J.PELVIS]);
  rot[J.CHEST] = mul(axis(Y, c - p), rot[J.CHEST]);
  // The row's lean out, as fk() rolls it (0.4 the pelvis, 0.3 the spine, 0.3 the chest).
  const out = (WALL_ROW[2] + entry[1]) * s * w * LEVEL;
  rot[J.NECK] = mul(axis(Z, out * 0.5), rot[J.NECK]);
  rot[J.HEAD] = mul(axis(Z, out * 0.5), rot[J.HEAD]);
};

/**
 * The feet and the wall-side hand on the wall, side `s`, weight `w`; `pel` the pelvis, (wx, wz)
 * the way to the wall. Each foot: still on the wall through its stance (STANCE), then up off it,
 * the knee driven through, ahead to its next plant. The hand brushes the wall as the far foot
 * lands and swings off it between.
 */
export const wallGoals = (me: State, s: number, m: number, pel: Vec3, goals: Goal[]) => {
  // A wall jump lets go of the wall: the hand at once (its push is kick.ts's), the feet over
  // LET_GO, so that they come off it with the legs' swing, not in a frame.
  const l = me.leap;
  const w = m * (1 - offWall(l));
  const wf = m * (1 - (l.wall && l.cue.t != Infinity ? l.w * ease(span(l.cue.t, 0, LET_GO)) : 0));
  const [cs, sn] = [Math.cos(me.yaw), Math.sin(me.yaw)];
  /** The point `x` right, `z` ahead of the body's middle, at the height `y`. */
  const R = (x: number, y: number, z: number, b = me.at): Vec3 => [
    b[0] + x * cs - z * sn,
    y,
    b[2] - z * cs - x * sn,
  ];
  const D = (x: number, y: number, z: number) => R(x, y, z, [0, 0, 0]);
  const [wx, wz] = me.wn;
  const n: Vec3 = [wx, 0, wz];
  const ahead = D(0, 0, 1);
  const onWall = frame(cross(n, ahead), n);
  const d = stanceOf(me.v);
  [s, -s].forEach((k, i) => {
    const u = (me.ph + 0.5 * i) % 1;
    const y0 = pel[1] - PLANT[1] - PLANT[2] * i;
    let at: Vec3;
    let off = 0;
    // The wall-side foot higher on the wall while on it (NEAR_LIFT).
    const lift = i ? 0 : NEAR_LIFT;
    if (u < d) {
      // Still on the wall: the body passes over it.
      at = R(s * PLANT[0], y0 + lift, STANCE * (1 - (2 * u) / d));
    } else {
      const t = (u - d) / (1 - d);
      // Up behind first, then through and ahead, highest at SWING[2] of the swing.
      const up =
        t < SWING[2]
          ? Math.sin((Math.PI / 2) * (t / SWING[2]))
          : Math.cos((Math.PI / 2) * ((t - SWING[2]) / (1 - SWING[2])));
      off = Math.sin(Math.PI * t);
      // Along the run: it leaves the wall going back as fast as it stood still on it, so the
      // thigh stays back while the heel rises; then the knee drives through, and the foot comes
      // down to the plant clawing back (a share CLAW of that speed). A cubic between the two.
      const v0 = ((-2 * STANCE) / d) * (1 - d);
      const a =
        STANCE * (-4 * t ** 3 + 6 * t * t - 1) +
        v0 * (t ** 3 - 2 * t * t + t) +
        CLAW * v0 * (t ** 3 - t * t);
      // Off the wall it swings under the hip, which sways out with the other foot's push.
      const out = SWING[1] + swayOf(me.ph, d);
      at = R(s * (PLANT[0] - out * off), y0 + lift * (1 - off) + SWING[0] * up ** 1.5, a);
    }
    const floor = mul(axis(Y, me.yaw), axis(X, -0.4));
    const sole = slerp(slerp(floor, onWall, SOLE), floor, ease(clamp(off * 1.6)));
    goals.push([k < 0 ? J.FOOT_L : J.FOOT_R, wf, at, D(KNEE[0] * s, KNEE[1], KNEE[2]), sole]);
  });
  const [touch, along] = brushOf(me.ph);
  const on = ease(span(touch, 0.25, 0.8));
  const hand = R(s * (PLANT[0] + 0.03 - BRUSH[2] * (1 - on)), pel[1] + BRUSH[0], along);
  // The palm on the wall while it brushes it, the fingers on along the forearm's line (reach.ts):
  // laid ahead and up whatever the forearm did, the wrist folded back and aside past what it
  // bends. Off the wall the hand goes back to the arm's swing.
  goals.push([
    s < 0 ? J.HAND_L : J.HAND_R,
    w,
    hand,
    D(s * ELBOW[0], ELBOW[1], ELBOW[2]),
    frame(n, D(0, FINGERS[0], FINGERS[1])),
    [-s * wx * on, 0, -s * wz * on],
  ]);
};
