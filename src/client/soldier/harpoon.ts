import { RUN_SPEED } from '../../shared/constants/core';
import { TAU, eyeHeight } from '../../shared/physics';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { clamp, frame } from '../gait/maths';
import { axes, grip as gripOf } from '../gun/reload';
import { add, basis, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { lifted } from './animate';
import { ease } from './carry';
import type { Runner } from './types';
import {
  PORT,
  LEVEL,
  FORE,
  FORE_AIMED,
  PALM,
  ROLL,
  FORTH,
  BLADED,
  SWAY,
  RAISE,
  LOWER,
  PACE_RATE,
  STRIDE_MOST,
  STRIDE_BACK,
  STALE,
} from './data/harpoon';
import { kit } from '../classes/kit';
export { PORT, LEVEL, FORE, BLADED, SWAY } from './data/harpoon';

/** `v` in the frame `[right, up, ahead]`. */
const within = ([r, u, f]: Vec3[], v: number[]): Vec3 =>
  [0, 1, 2].map(i => r[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;

/** What the harpoon's hold keeps from frame to frame (Runner.shaft), and the clock (r.t) it was last moved at. */
export interface Shaft {
  at: number;
  /** The speed its sway goes by, the stride's phase last seen and how far the sway is off it, and how far it is raised to aim. */
  pace: number;
  phase: number;
  off: number;
  up: number;
}

/**
 * Moves `r`'s harpoon on to his clock: a stop, or a run turned back, takes his speed to nothing and
 * up again in three ticks and puts the stride on the other foot at once (gait/update.ts), and a
 * shot raises his aim in a frame. The harpoon has weight: its sway keeps its pace and its beat
 * through those, and it comes up over RAISE seconds.
 */
const shaftOf = (r: Runner): Shaft => {
  const speed = Math.hypot(r.p.vx, r.p.vz);
  const { phase } = r.gait;
  const h = r.shaft;
  const dt = h ? r.t - h.at : 0;
  if (!h || dt < 0 || dt > STALE) {
    return (r.shaft = { at: r.t, pace: speed, phase, off: 0, up: r.aim });
  }
  if (dt > 0) {
    const turns = (v: number) => v - Math.round(v);
    const step = turns(phase - h.phase);
    h.off =
      turns(h.off - (Math.abs(step) > STRIDE_MOST * dt ? step : 0)) * Math.exp(-dt * STRIDE_BACK);
    h.pace += (speed - h.pace) * (1 - Math.exp(-dt * PACE_RATE));
    h.up += clamp(r.aim - h.up, -dt / LOWER, dt / RAISE);
    [h.at, h.phase] = [r.t, phase];
  }
  return h;
};

/** Both his arms halfway through a run's swing, made once: what the hold lays them from. */
let carrying: Quat[] | undefined;

/**
 * The pose `from` with the Hunter's harpoon in both hands: at the ready across his body, levelled
 * at his shot as much as he aims (Shaft.up), the right hand on its grip and the left under its body.
 */
export const shafted = (from: Pose, r: Runner): Pose => {
  const { p } = r;
  const shaft = shaftOf(r);
  const k = ease(shaft.up);
  const run = ease(shaft.pace / RUN_SPEED);
  const sprint = ease((shaft.pace - RUN_SPEED - 0.5) / 1.5) * (1 - k);
  const ph = shaft.phase + shaft.off;
  const flat = basis(p.yaw, 0);
  const rot = from.rot.slice();
  let q: Pose = { ...from, rot };
  // The arms from one same place each frame: reach() keeps the turn of the bones it is given, and
  // the empty arms' swing under the hold (supple()) rolled the forearms, at a jump as he stopped.
  carrying ??= [-1, 1].flatMap((sd, i) => {
    const [upper, lower] = kit.hunter.swing(sd, 0.25, RUN_SPEED);
    return [mul(upper, axis([0, 1, 0], ROLL[i])), lower];
  });
  [rot[J.ARM_L], rot[J.FOREARM_L], rot[J.ARM_R], rot[J.FOREARM_R]] = carrying;
  // The left shoulder a little forward after its hand, so that the arm is never straight.
  rot[J.CLAVICLE_L] = mul(rot[J.CLAVICLE_L], axis([0, 1, 0], -FORTH));
  // The chest bladed behind it, the head left on his look.
  const neck = solve(q).rot[J.NECK];
  for (const [j, k] of [
    [J.SPINE, 0.4],
    [J.CHEST, 0.6],
  ]) {
    const up = solve(q).rot[PARENT[j]];
    rot[j] = mul(inv(up), mul(axis([0, 1, 0], -k * BLADED), mul(up, rot[j])));
  }
  rot[J.NECK] = mul(inv(solve(q).rot[J.CHEST]), neck);
  /** His own joints under the runner's turns. */
  const own = (pose: Pose) => {
    const s = solve(pose);
    return { rot: s.rot, pos: kit.hunter.hunterPose(s.pos, s.rot, pose.at, pose.yaw) };
  };
  let s = own(q);
  // At the ready: from the chest, so that it rides the trunk's bob and breath.
  const [i0, i1, i2, i3] = SWAY.idle;
  const side =
    (1 - run) * i1 * Math.sin(TAU * i0 * r.t) + run * SWAY.run[0] * Math.cos(TAU * (ph - 0.08));
  const up = (1 - run) * i3 * Math.sin(TAU * i2 * r.t + 1) - SWAY.sprint * sprint;
  const pump = run * SWAY.run[1] * Math.cos(TAU * ph);
  const carry = basis(p.yaw + side, up);
  const ready = add(
    s.pos[J.CHEST],
    within(flat, [PORT.grip[0], PORT.grip[1], PORT.grip[2] + pump]),
  );
  const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const level = add(eye, within(basis(p.yaw, p.pitch), LEVEL));
  const grip = ready.map((v, i) => v + (level[i] - v) * k) as Vec3;
  const at = within(carry, PORT.way);
  const to = unit(sub(r.focus, level));
  const way = unit(at.map((v, i) => v + (to[i] - v) * k) as Vec3);
  // Its right and up as near his as they can be, across the way it points.
  const right = unit(sub(flat[0], way.map(v => v * dot(flat[0], way)) as Vec3));
  const top = unit(
    sub(
      sub(flat[1], way.map(v => v * dot(flat[1], way)) as Vec3),
      right.map(v => v * dot(flat[1], right)) as Vec3,
    ),
  );
  q = lifted(q, s, [grip, [right, top, way]], 1);
  s = own(q);
  // The harpoon as the right hand has it, which is not quite where it was sent (lifted() lays the
  // runner's own shorter arm): the left hand goes to it there, and does not slide along it.
  const turned = s.rot[J.HAND_R];
  const [held, [beside, over, point]] = [gripOf(s.pos[J.HAND_R], turned), axes(turned)];
  const [far, high] = [0, 1].map(i => FORE[i] + (FORE_AIMED[i] - FORE[i]) * k);
  // The left hand under its body, the palm up against it and the fingers across it, from his
  // left: both hands stay on it as he runs. The elbow down and out.
  const fore = [0, 1, 2].map(i => held[i] + point[i] * far + over[i] * high) as Vec3;
  const across = unit([0, 1, 2].map(i => beside[i] + 0.35 * point[i]) as Vec3);
  const wrist = fore.map((v, i) => v - PALM * across[i]) as Vec3;
  reach(q, s, J.ARM_L, wrist, within(flat, [-0.6, -1, -0.2]));
  q.rot[J.HAND_L] = mul(inv(solve(q).rot[J.FOREARM_L]), frame(over, across));
  return q;
};
