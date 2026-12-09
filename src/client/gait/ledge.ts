// The ledge in third person (clip/ledge.ts): the grab and the hang played on time from the grab,
// the climb on its way up, then on time as the body stands on the top. Its rows stand in for the
// hang's and the climb's MOVES (build()), its pelvis is held under the top as the arms let it, and
// its hands and feet go onto the top and the wall (reach()). The first person reads its play heads
// too (body/ledge.ts, play/effects.ts). Visual only.
import { CLIMB_EXIT_SPEED } from '../../shared/constants/movement';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { channel, sample } from '../clip/clip';
import { FACE, ledgeU } from '../clip/ledge-eye';
import {
  AFTER_RUN,
  CLIMB_BODY,
  CLIMB_U,
  CLIMB_HIP,
  FEET_OFF,
  FEET_ON,
  FOOT_APART,
  FOOT_DOWN,
  FOOT_OFF,
  FOOT_PITCH,
  FOOT_UNDER,
  HANG_BODY,
  HANG_BREATH,
  HANG_HIP,
  HANG_SHIFT,
  HANG_SWAY,
  HAND_APART,
  HAND_IN,
  HAND_IN_TOP,
  HAND_UP,
  HAND_ON,
  STEP_IN,
  STEP_LIFT,
  STEP_L,
  STEP_R,
  U_AFTER,
  U_END,
} from '../clip/ledge';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Quat } from '../rig';
import { span } from '../shape/ease';
import { SOLE, TAU, X, Z, clamp, ease, frame, lin } from './maths';
import { MOVE, MOVES } from './moves';
import type { State } from './state';

/** The ledge under way, as the body and the first person read it. */
export interface Ledge {
  /** Seconds since the grab (Infinity: none yet). */
  t: number;
  /** The climb's way (0 hanging, 1 over the top, then U_AFTER a second), and seconds since it ended (-1 before). */
  u: number;
  after: number;
}

export const createLedge = (): Ledge => ({ t: Infinity, u: 0, after: -1 });

/**
 * One frame on: a grab starts the clip on time, the climb moves it on its way, and once on the top
 * it plays on time until the body stands (`standing()`).
 */
export const ledgeOn = (me: State, p: PlayerState, dt: number) => {
  const l = me.ledge;
  const was = me.fresh ? -1 : me.q.mode;
  if (p.mode == MODE.HANG) {
    if (was != MODE.HANG && was != MODE.CLIMB) {
      [l.t, l.u, l.after] = [0, 0, -1];
    } else {
      l.t += dt;
    }
  } else if (p.mode == MODE.CLIMB) {
    // A climb seen with no hang before it (a snapshot missed): the grab long done.
    if (was != MODE.HANG && was != MODE.CLIMB) {
      [l.t, l.u, l.after] = [1, 0, -1];
    }
    l.t += dt;
    l.u = Math.max(l.u, Math.min(ledgeU(p, me.lip), 1));
  } else if (was == MODE.CLIMB && p.mode == MODE.GROUND && l.u >= CLIMB_U) {
    // Over the top (a climb cut short, by a snapshot or a test, plays nothing on).
    [l.after, l.u] = [0, 1];
  } else if (l.after >= 0) {
    // Run off the top, the body is up sooner and the stride has the legs (AFTER_RUN).
    const fast = Math.max(0, Math.hypot(p.vx, p.vz) - CLIMB_EXIT_SPEED);
    l.after += dt * (1 + AFTER_RUN * fast);
    l.u = 1 + l.after * U_AFTER;
    if (l.u >= U_END || !(p.mode == MODE.GROUND || p.mode == MODE.CROUCH)) {
      l.after = -1;
    }
  }
};

/** Whether the body still stands up from a climb (the climb's move kept on, build()). */
export const standing = (l: Ledge): boolean => l.after >= 0;

/** The rows the hang's and the climb's moves take, sampled into, kept between frames. */
const hangRow = MOVES[MOVE.HANG].slice();
const climbRow = MOVES[MOVE.CLIMB].slice();

/** The row of the move `k` (MOVE.HANG or MOVE.CLIMB) as the ledge plays it. */
export const ledgeRow = (me: State, k: number): number[] =>
  k == MOVE.HANG
    ? sample(HANG_BODY, me.ledge.t, hangRow)
    : sample(CLIMB_BODY, me.ledge.u, climbRow);

/**
 * The pelvis held under the top as it hangs and climbs, whatever the sim's height (which settles at
 * the hang's after the grab and rises in a straight line), and the hang kept alive: the chest
 * breathes, the body sways about the hands. `hang` and `climb` are the moves' weights.
 */
export const ledgeHips = (me: State, hang: number, climb: number) => {
  const k = clamp(hang + climb);
  if (k < 0.002) {
    return;
  }
  const l = me.ledge;
  const e = me.lip[4];
  const y = hang * channel(HANG_HIP, 0, l.t) + climb * channel(CLIMB_HIP, 0, l.u);
  const h = me.out.hips;
  // Never more than 0.4 m off where the sim has the body (a ledge far from it is no ledge held).
  const to = clamp(e + y / Math.max(k, 1e-3) - me.at[1] - me.REST[0][1], -0.4, 0.4);
  h[1] += (to - h[1]) * k;
  const { rot } = me.out;
  const live = hang * (1 - climb);
  const b = live * HANG_BREATH[1] * Math.sin(TAU * HANG_BREATH[0] * me.time + me.who[1] * 5);
  const s = live * HANG_SWAY[1] * Math.sin(TAU * HANG_SWAY[0] * me.time + me.who[5] * 7);
  rot[J.CHEST] = mul(rot[J.CHEST], axis(X, b));
  rot[J.PELVIS] = mul(axis(Z, s), rot[J.PELVIS]);
};

/** A goal of reach(): the joint, its weight, where it goes, the bend's way, its turn in the world. */
type Goal = [number, number, Vec3, Vec3, Quat];

/**
 * The hands on the top and the feet on the wall, then onto the top, into `goals`; `pel` is the
 * pelvis as posed, `D` turns a direction from the body's frame into the world's.
 */
export const ledgeGoals = (
  me: State,
  hang: number,
  climb: number,
  pel: Vec3,
  D: (x: number, y: number, z: number) => Vec3,
  goals: Goal[],
) => {
  const l = me.ledge;
  const [gx, gz, nx, nz, e] = me.lip;
  const k = clamp(hang + climb);
  /** The point `a` towards the wall from where the body hung, `s` along it to the right, at `y`. */
  const P = (a: number, s: number, y: number): Vec3 => [
    gx + nx * a - nz * s,
    y,
    gz + nz * a + nx * s,
  ];
  // The hands: each from its landing on the top, a beat apart, until the body is over them.
  const off = 1 - ease(span(l.u, HAND_UP[0], HAND_UP[1]));
  const went = (pel[0] - gx) * nx + (pel[2] - gz) * nz;
  [-1, 1].forEach((s, i) => {
    const on = ease(span(l.t, HAND_ON[i] - HAND_IN, HAND_ON[i])) * off;
    goals.push([
      s < 0 ? J.HAND_L : J.HAND_R,
      k * on,
      P(Math.max(HAND_IN_TOP, went + 0.12), s * HAND_APART, e + 0.03),
      D(s * 0.8, -0.2, 0.6),
      frame([0, s, 0], [nx, 0, nz]),
    ]);
  });
  // The feet: onto the wall as the legs swing in, shifting on it one after the other; up it with
  // the pull-up, then off it, the right knee up onto the top and the left stepping through,
  // each from where it was up over the lip and in onto the top.
  const wall = mul(frame([-nz, 0, nx], [0, -1, 0]), axis(X, FOOT_PITCH));
  const flat = frame([-nz, 0, nx], [0, -1, 0]);
  [-1, 1].forEach((s, i) => {
    const shift =
      HANG_SHIFT[1] * Math.sin(TAU * HANG_SHIFT[0] * me.time + (i ? Math.PI : 0) + me.who[5] * 3);
    const [a, b] = FEET_OFF[i];
    const [s0, s1, s2, s3] = s < 0 ? STEP_L : STEP_R;
    const q = climb * span(l.u, s0, s1);
    const held = Math.max(1 - ease(span(l.u, a, b)), climb * ease(q));
    const on = ease(span(l.t, FEET_ON[0], FEET_ON[1])) * held * (1 - ease(span(l.u, s2, s3)));
    const y = Math.max(e - FOOT_DOWN, pel[1] - FOOT_UNDER - 0.1 * i) + shift * (1 - climb);
    // Up first, clear of the lip, then in over it and down onto the top.
    const [up, inward] = [ease(span(q, 0, 0.6)), ease(span(q, 0.3, 1))];
    goals.push([
      s < 0 ? J.FOOT_L : J.FOOT_R,
      k * on,
      P(
        FACE - FOOT_OFF + (FOOT_OFF + STEP_IN[i]) * inward,
        s * FOOT_APART,
        y + (e + SOLE - y) * up + STEP_LIFT * Math.sin(Math.PI * q),
      ),
      lin(D(s * 0.55, 0.3, -0.8), 1 - inward, D(s * 0.2, 0.5, -1), inward),
      slerp(wall, flat, inward),
    ]);
  });
};
