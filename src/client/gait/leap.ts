// A jump's body move (clip/data.ts LEAP_*): started by the take-off seen in the states, played on
// the frame's dt, laid over the air's poses with a weight per part of the body, and reaching for
// the floor as the flight foresees it (clip/flight.ts). Visual only.
import { SPRINT_SPEED } from '../../shared/constants/movement';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { blend, cue, sample, tick } from '../clip/clip';
import type { Cue } from '../clip/clip';
import {
  ABSORB,
  ABSORB_RUN,
  ABSORB_STAND,
  LEAP_RUN,
  LEAP_STAND,
  LEAP_W,
  REACH_RUN,
  REACH_STAND,
} from '../clip/data';
import { REACH } from '../clip/eye';
import { LEAP_WALL, TWIST } from '../clip/kick';
import { PLAYER_R } from '../../shared/constants/core';
import { TOWARD } from '../../shared/physics/maths';
import { flight, fly } from '../clip/flight';
import type { Flight } from '../clip/flight';
import { onChain } from '../../shared/ninja/grapple';
import { JOINT as J, axis, mul, slerp } from '../rig';
import { Y, clamp, ease } from './maths';
import { FK, fk } from './moves';
import type { Floor } from './types';
import type { State } from './state';

/** Upward speed (m/s) from which leaving a floor, a wall or a ledge is a jump, not a step off. */
export const TAKE_OFF = 2;
/** Seconds the jump's pose takes to let go on a landing or a grab, eased out from its whole. */
const LET_GO = 0.25;

/** The jump of one runner, as the body and the first-person arms read it. */
export interface Leap {
  /** The clip's play head, from the take-off. */
  cue: Cue;
  /** 0 to 1: how much of the jump shows, 1 from the take-off, let go once out of the air. */
  w: number;
  /** Seconds out of the air (0 in it), and the weight it left the air with: the let-go's start. */
  off: number;
  lift: number;
  /** 1 when it came down onto a floor (the legs take the landing, ABSORB), 0 onto a wall or a ledge. */
  down: number;
  /** 0 standing to 1 at a sprint: the speed it was taken at. */
  run: number;
  /** The push-off leg: 1 the right, -1 the left. */
  side: number;
  /** 0 to 1: how far the reach for the floor has come (REACH). */
  reach: number;
  /** The flight: its time left to the floor. */
  fl: Flight;
  /**
   * A kick off a wall-run (clip/kick.ts): the wall's side, 1 on the right, -1 on the left, 0 for a
   * jump off a floor or a ledge; the way to the wall (x, z); and its face, as the distance along
   * that way from the world's origin.
   */
  wall: number;
  n: [number, number];
  face: number;
  /** Where the pushing hand met the wall, in the world, once the push has posed it (kick.ts). */
  pin: [number, number, number];
  pinned: boolean;
}

export const createLeap = (): Leap => ({
  cue: cue(),
  w: 0,
  off: 0,
  lift: 0,
  down: 0,
  run: 0,
  side: 1,
  reach: 0,
  fl: flight(),
  wall: 0,
  n: [0, 0],
  face: 0,
  pin: [0, 0, 0],
  pinned: false,
});

/**
 * A kick off the wall `prev` ran along: the leg and the hand on the wall's side push. Its side is
 * the one the wall is on from the body's heading (yaw 0 faces -z, its right is +x); its face is
 * PLAYER_R from the body, which a wall-run keeps against it.
 */
const kicked = (l: Leap, prev: PlayerState) => {
  const [nx, nz] = TOWARD[prev.wall];
  const right = nx * Math.cos(prev.yaw) - nz * Math.sin(prev.yaw);
  l.wall = l.side = right < 0 ? -1 : 1;
  l.n = [nx, nz];
  l.pinned = false;
  l.face = (prev.x + nx * PLAYER_R) * nx + (prev.z + nz * PLAYER_R) * nz;
};

/** Rows the pose is sampled into, kept between frames. */
const [a, b, row] = [0, 1, 2].map(() => new Array<number>(LEAP_W + 3).fill(0));

/** The row for a push off the left foot: the legs, the arms and the sideways channels mirrored. */
export const mirror = (r: number[]) => {
  [r[3], r[5]] = [r[5], r[3]];
  [r[4], r[6]] = [r[6], r[4]];
  [r[7], r[9]] = [r[9], r[7]];
  [r[8], r[10]] = [r[10], r[8]];
  r[2] = -r[2];
  r[13] = -r[13];
};

/**
 * One frame on: a take-off (out of a floor, a wall or a ledge into the air, rising faster than
 * TAKE_OFF) starts the clip; the flight foresees the floor. `prev` is the state of the last frame.
 */
export const leapOn = (
  me: State,
  p: PlayerState,
  prev: PlayerState,
  air: boolean,
  dt: number,
  floor?: Floor,
) => {
  const l = me.leap;
  if (me.fresh) {
    [l.w, l.off, l.reach, l.cue.t] = [0, 0, 0, Infinity];
    l.fl.t = -1;
    return;
  }
  const was = prev.mode == MODE.AIR || onChain(prev.mode);
  if (air && !was && p.vy > TAKE_OFF) {
    l.cue.t = 0;
    l.w = 1;
    l.run = clamp(Math.hypot(p.vx, p.vz) / SPRINT_SPEED);
    // The foot that pushes is the one further through its stance: the other is on its way forward.
    const [f0, f1] = me.feet;
    l.side = f0.on && (!f1.on || f0.x0 > f1.x0) ? -1 : 1;
    l.wall = 0;
    if (prev.mode == MODE.WALLRUN) {
      kicked(l, prev);
    }
  } else {
    tick(l.cue, dt);
  }
  // Let go with no speed at first, so that no frame jumps from the jump's pose to the floor's.
  if (air) {
    l.off = 0;
  } else {
    if (l.off == 0) {
      [l.lift, l.down] = [l.w, +p.ground];
    }
    l.off += dt;
    l.w = l.lift * (1 - ease(l.off / LET_GO));
  }
  // A probe for the floor just under the feet: one that finds none gives back their height.
  const g = air && floor ? floor(p.x, p.z) : p.y;
  fly(l.fl, air, p.y, p.vy, dt, g === p.y ? undefined : g);
  l.reach = air ? ease(1 - l.fl.left / REACH) : l.reach;
};

/** The weights of the legs, the trunk and the arms of the jump's pose, as leapRow() left them. */
const weights = [0, 0, 0];
/** The kick's turn away from the wall (TWIST): the pelvis's, the chest's over it. */
const twist = [0, 0];

/**
 * Samples the jump's pose for this frame (`row`) and its weights per part of the body: the legs
 * and the pelvis, then the trunk, then the arms. True when it covers the whole body, so that the
 * air's poses under it (AIR, RISE) need not be laid at all.
 */
export const leapRow = (me: State): boolean => {
  const l = me.leap;
  const k = l.cue.t == Infinity ? 0 : l.w;
  if (k < 0.002) {
    weights.fill(0);
    return false;
  }
  if (l.wall) {
    sample(LEAP_WALL, l.cue.t, row);
  } else {
    sample(LEAP_STAND, l.cue.t, a);
    sample(LEAP_RUN, l.cue.t, b);
    blend(a, b, l.run, row);
  }
  blend(REACH_STAND, REACH_RUN, l.run, a);
  blend(row, a, l.reach, row);
  // On a floor the legs fold from the reach to take the landing, as the pose lets go.
  if (l.off > 0 && l.down) {
    blend(ABSORB_STAND, ABSORB_RUN, l.run, b);
    blend(row, b, ease(l.off / ABSORB), row);
  }
  if (l.side < 0) {
    mirror(row);
  }
  // The weights pass no whole: an overshoot is the joints', not a pose beyond the clip's.
  for (let i = 0; i < 3; i++) {
    weights[i] = Math.min(row[LEAP_W + i], 1) * k;
  }
  if (l.wall) {
    sample(TWIST, l.cue.t, twist);
  } else {
    twist.fill(0);
  }
  return weights[0] == 1 && weights[1] == 1 && weights[2] == 1;
};

/** Lays the pose leapRow() sampled over the air's (AIR, RISE), each part of the body by its weight. */
export const leapPose = (me: State) => {
  const [legs, trunk, arms] = weights;
  if (legs + trunk + arms < 0.006) {
    return;
  }
  const to = fk(row);
  const { rot } = me.out;
  for (const j of FK) {
    const w = j == J.PELVIS || j >= J.THIGH_L ? legs : j == J.SPINE || j == J.CHEST ? trunk : arms;
    rot[j] = slerp(rot[j], to[j], w);
  }
  // A kick turns the hips away from the wall, then the chest past them.
  if (twist[0] || twist[1]) {
    const by = me.leap.wall;
    rot[J.PELVIS] = mul(axis(Y, by * twist[0] * legs), rot[J.PELVIS]);
    rot[J.CHEST] = mul(axis(Y, by * twist[1] * trunk), rot[J.CHEST]);
  }
  const h = me.out.hips;
  h[0] += (row[13] - h[0]) * legs;
  h[1] += (row[0] - h[1]) * legs;
  h[2] += (row[12] - h[2]) * legs;
};
