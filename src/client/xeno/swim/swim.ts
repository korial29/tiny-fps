// The xenomorph swimming (wave.ts): its whole pose laid over the gait's while it is in the water,
// as fours.ts lays the body on all fours. Stretched out along the water, the head ahead, the arms
// pinned back along the flanks, the legs together trailing with the toes pointed, the spine, the
// pelvis and the legs bending with the wave the tail carries on. Treading water it hangs tilted
// up, the wave slower and smaller, the arms sculling a little. No DOM.
import { BLOW } from '../../../shared/constants/health';
import { TAU } from '../../../shared/physics';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { arc, clamp } from '../../gait/maths';
import { JOINT as J, JOINTS, axis, mul, slerp } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { damp, sway } from '../../spring';
import { FULL_RATE, IDLE_AMP, IDLE_RATE, STATION, TOP, heading } from './wave';
import type { Wave } from './wave';

/**
 * The trunk's tilt from upright, radians: swimming, near flat on the water (its head a little up),
 * and treading water, hung at a slant. The look's pitch tips it further: down into a dive.
 */
export const [FLAT, SLANT, DIVE] = [1.45, 0.85, 0.7];
/** The speed, m/s, from which it swims stretched out: under it, it hangs more upright, treading water. */
const LAID = 2.5;
/** How far the pelvis sits behind the player's place, swimming and treading water (metres): the chest over it. */
const BACK = [0.38, 0.12];
/** The pelvis' height off its rest, swimming and treading water: the back awash, the head out treading. */
const HIGH = [0.02, -0.22];
/** The tail's elevation over the level, swimming and treading water (radians): trailing flat, hanging. */
const RISE = [0.04, -0.55];
/** The face's pitch under the level (radians): it looks a little down ahead, the long skull leading. */
const FACE = 0.35;

const [X, Y, Z]: [number, number, number][] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const ID: Quat = [0, 0, 0, 1];

export interface Swim {
  /** Moves to the state `p` after dt seconds. */
  update(p: PlayerState, dt: number): void;
  /** `pose` with the swimming body laid over it, as far as it has blended in. */
  apply(pose: Pose): Pose;
  /** How far in the swim, 0 to 1. */
  readonly weight: number;
  /** How much of a full swim it is in, 0 treading water to 1 at full speed, eased. */
  readonly share: number;
  /** The wave as the tail takes it (back.ts), the same object each frame. */
  readonly wave: Wave;
}

export const createSwim = (): Swim => {
  /** Springs, a value and its speed each: in the water, the speed's share, the trunk's tilt, the heading, the arms let go to a claw blow, the wave's drive. */
  const sp = [0, 0, 0, 0, SLANT, 0, 0, 0, 0, 0, 0, 0];
  const wave: Wave = { w: 0, ph: 0, amp: 0, rise: 0, pelvis: 0 };
  let [known, look, pitch] = [false, 0, 0];
  /** The heading the body swims to, unwrapped so its spring never goes the long way round. */
  let aim = 0;
  /** The pose's rotations, made once. */
  const rot: Quat[] = Array.from({ length: JOINTS }, () => ID);
  const q: Pose = { at: [0, 0, 0], yaw: 0, hips: [0, 0, 0], rot };

  const update = (p: PlayerState, dt: number) => {
    dt = clamp(dt, 0, 0.1);
    const swims = p.mode == MODE.SWIM && !p.down;
    const v = Math.hypot(p.vx, p.vz);
    const speed = Math.hypot(v, p.vy);
    // Stretched out from a slow swim on; the wave quickens and grows up to its top speed.
    const g = clamp(speed / LAID);
    const drive = clamp(speed / TOP);
    // It swims where it goes, turning past it a little and settling; treading water it keeps its
    // heading, drifting to the look.
    const to = v > 0.6 ? Math.atan2(-p.vx, -p.vz) : g < 0.1 ? p.yaw : aim;
    aim = known ? aim + arc(aim, to) : to;
    if (!known) {
      [sp[0], sp[2], sp[4], sp[6], sp[10]] = [+swims, g, SLANT, aim, drive];
      known = true;
    }
    damp(sp, 0, +swims, 6, dt);
    // Its claws strike from the swim (the gait's blow, laid over the swimming trunk), as on all fours.
    const claws = !!p.swing && (p.cut == BLOW.CLAW_L || p.cut == BLOW.CLAW_R);
    damp(sp, 8, +claws, 18, dt);
    damp(sp, 2, g, 4, dt);
    damp(sp, 10, drive, 3, dt);
    const s = sp[2];
    // Diving it goes head down, looking up it rises: the look's pitch, in a swim only.
    const tilt = SLANT + (FLAT - SLANT) * s - DIVE * s * clamp(p.pitch, -1.2, 1.2);
    sway(sp, 4, clamp(tilt, 0.5, 2.4), 7, dt, 0.55);
    sway(sp, 6, aim, v > 0.6 ? 6 : 2, dt, 0.5);
    [look, pitch] = [p.yaw, p.pitch];
    const d = clamp(sp[10]);
    wave.ph = (wave.ph + dt * (IDLE_RATE + (FULL_RATE - IDLE_RATE) * d)) % 1;
    wave.amp = IDLE_AMP + (1 - IDLE_AMP) * d;
    wave.w = clamp(sp[0]);
    wave.pelvis = heading(STATION.pelvis, wave.ph, wave.amp);
    // The tail along the body laid flat; down when it hangs treading water.
    wave.rise = Math.PI / 2 - sp[4] + RISE[1] + (RISE[0] - RISE[1]) * s;
  };

  const apply = (pose: Pose): Pose => {
    const w = wave.w;
    if (w < 0.002) {
      return pose;
    }
    const [ph, amp, s] = [wave.ph, wave.amp, clamp(sp[2])];
    const idle = 1 - s;
    const at = (k: number) => heading(k, ph, amp);
    const [hH, hN, hC, hS, hP, hL] = [
      at(STATION.head),
      at(STATION.neck),
      at(STATION.chest),
      at(STATION.spine),
      wave.pelvis,
      at(STATION.legs),
    ];
    const tilt = sp[4];
    // The body's heading in the pose's frame (it faces the look's yaw).
    const yaw = sp[6] - pose.yaw;
    // The pelvis: turned to the heading and on the wave, laid down by the tilt, rolling a little
    // with the wave as it pushes on the water.
    const roll = 0.1 * amp * Math.sin(TAU * (ph - 0.1));
    rot[J.PELVIS] = mul(axis(Y, yaw + hP), mul(axis(X, -tilt), axis(Y, roll)));
    // Up the spine each joint takes the bend between its station and the one below: the wave
    // reaches the head first, the pelvis after it. Its roll undone up the chest.
    rot[J.SPINE] = mul(axis(Z, hS - hP), axis(Y, -0.5 * roll));
    rot[J.CHEST] = mul(axis(Z, hC - hS), axis(Y, -0.4 * roll));
    // The head up off the trunk to look ahead, a little down; turned a little toward the look, and
    // steadied against the wave (a swimmer's gaze holds).
    const ext = clamp(tilt - FACE + 0.5 * clamp(pitch, -1, 1), 0, 1.5);
    const turn = clamp(arc(sp[6], look), -0.7, 0.7) * 0.35;
    rot[J.NECK] = mul(axis(X, 0.55 * ext), axis(Z, hN - hC + turn));
    rot[J.HEAD] = mul(axis(X, 0.45 * ext), axis(Z, 0.5 * (hH - hN) + turn));
    // The arms: swimming, pinned back along the flanks, the elbows a little out and up, the hands
    // by the hips, the fingers trailing, swayed by the water as the chest turns on the wave;
    // treading water, sculling forward and out in turn.
    const drag = 0.12 * amp * Math.cos(TAU * (ph - 0.35));
    for (const sd of [-1, 1]) {
      const [arm, fore, hand] =
        sd < 0 ? [J.ARM_L, J.FOREARM_L, J.HAND_L] : [J.ARM_R, J.FOREARM_R, J.HAND_R];
      const k = Math.sin(TAU * ph + (sd < 0 ? 0 : Math.PI));
      const pinned = mul(axis(Z, -sd * 0.12 + drag), axis(X, -0.35));
      const scull = mul(axis(Z, sd * (0.55 + 0.2 * k)), axis(X, 0.55 + 0.35 * k));
      rot[arm] = slerp(pinned, scull, idle);
      rot[fore] = slerp(axis(X, 0.4), axis(X, 0.95 - 0.25 * k), idle);
      rot[hand] = slerp(axis(X, -0.15), axis(Z, sd * 0.3 * k), idle);
      rot[arm - 1] = ID;
      // A claw blow: the gait's arms, about the swimming chest.
      const f = clamp(sp[8]);
      for (let j = arm - 1; f > 0.002 && j <= hand; j++) {
        rot[j] = slerp(rot[j], pose.rot[j], f);
      }
    }
    // The legs together trailing straight, on the wave from the hips, the toes pointed; treading
    // water, a slow kick in turn.
    for (const sd of [-1, 1]) {
      const [thigh, shin, foot, toe] =
        sd < 0
          ? [J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L]
          : [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R];
      const k = Math.sin(TAU * ph + (sd < 0 ? 0 : Math.PI));
      rot[thigh] = mul(axis(Z, hL - hP - sd * 0.07), axis(X, idle * (0.25 + 0.3 * k)));
      rot[shin] = axis(X, -(0.1 + idle * (0.35 + 0.25 * k)));
      rot[foot] = axis(X, -(1.25 - 0.4 * idle));
      rot[toe] = axis(X, -0.35 * s);
    }
    // The pelvis behind the player's place, so the chest is over it, at the water: bobbing with
    // each push and, treading water, with each stroke.
    const back = BACK[1] + (BACK[0] - BACK[1]) * s;
    const side = -0.04 * amp * Math.sin(TAU * (ph - STATION.pelvis / 0.8));
    const bob = (0.015 * s + 0.03 * idle) * Math.sin(TAU * (2 * s + idle) * ph);
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
    q.hips = [n * back + c * side, HIGH[1] + (HIGH[0] - HIGH[1]) * s + bob, c * back - n * side];
    [q.at, q.yaw, q.rest] = [pose.at, pose.yaw, pose.rest];
    if (w > 0.998) {
      return q;
    }
    return {
      ...pose,
      hips: pose.hips.map((v, i) => v + (q.hips[i] - v) * w) as Pose['hips'],
      rot: pose.rot.map((r, j) => slerp(r, rot[j], w)),
    };
  };

  return {
    update,
    apply,
    get weight() {
      return wave.w;
    },
    get share() {
      return clamp(sp[2]);
    },
    wave,
  };
};
