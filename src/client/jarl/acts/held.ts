// The red the Jarl holds up by the throat (docs/JARL.md "Grab"), of any class: turned to him, his neck
// in the fist, both hands on the wrist that chokes him, his legs kicking at the air; jolted at each
// squeeze, weaker as it lasts. Laid over his own pose by soldier/stance.ts.
import { GRAB } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { wield } from '../../body/wield';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { IDENTITY, JOINT as J, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { ease } from '../../shape/ease';
import { bump, drift, eased, knock } from '../../dictator/acts/life';
import type { Stood } from '../state';
import { HELD } from './data';

type Solved = ReturnType<typeof solve>;
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const E = (bow: number, turned: number, lean: number): Quat =>
  mul(axis(Y, turned), mul(axis(Z, lean), axis(X, -bow)));
const TAU = 2 * Math.PI;

/** What the pose is made for: his class's bones (hunterPose()) when they are not the runner's, his own seed. */
export interface Hung {
  own?: (s: Solved, q: Pose) => Vec3[];
  seed: number;
}

/** `live` held up in the fist told by `by`. */
export const heldPose = (live: Pose, by: Stood, { own, seed }: Hung): Pose => {
  const { t, grip, wrist, elbow } = by;
  const D = (c: number, rate: number) => drift(t + seed * 7.3, 200 + c, rate);
  // Wild at first, then his strength goes; each squeeze takes him again.
  const every = GRAB.every / TICK_HZ;
  const last = Math.max(1, Math.round(t / every)) * every;
  const choke = bump(t, last - 0.06, last + 0.36);
  const fight = Math.max(0.35, 1 - 0.26 * t) * (0.85 + 0.2 * D(0, 0.8)) + 0.3 * choke;
  const up = 1 - eased(t, [0, 0.34]);
  const jolt = knock(t, last, 0.45, 2.7);
  const rot = live.rot.map((_, j) => (j < J.THIGH_L ? IDENTITY : live.rot[j]));
  const q: Pose = { ...live, yaw: by.yaw + Math.PI, hips: [0, 0, 0], rot };
  rot[J.PELVIS] = E(
    -0.1 + 0.35 * up + 0.1 * D(1, 1.3) * fight + 0.12 * jolt,
    0.22 * fight * Math.sin(TAU * 0.83 * t + seed) + 0.1 * D(2, 1.1),
    0.1 * fight * Math.sin(TAU * 0.61 * t + 1 + seed),
  );
  rot[J.SPINE] = E(
    -0.12 - 0.1 * jolt + 0.06 * D(3, 1.5),
    0.1 * fight * D(4, 1.7),
    0.05 * D(5, 1.2),
  );
  rot[J.CHEST] = E(
    -0.1 - 0.08 * choke + 0.05 * D(6, 1.4),
    0.08 * fight * D(7, 1.6),
    0.05 * D(8, 1.3),
  );
  // His chin shoved up by the fist, his head working against it.
  rot[J.NECK] = E(-0.22 + 0.05 * D(9, 1.9), 0.06 * D(10, 1.5), 0.05 * D(11, 1.6));
  rot[J.HEAD] = E(
    -0.3 - 0.12 * choke + 0.08 * D(12, 2.1),
    0.24 * fight * D(13, 1.7),
    0.12 * fight * D(14, 1.5) + 0.05,
  );
  rot[J.CLAVICLE_R] = axis(Z, 0.28 + 0.06 * choke);
  rot[J.CLAVICLE_L] = axis(Z, -0.24 - 0.07 * choke);
  // The legs run in the air, each at its own pace, the shins after the thighs; slack between kicks.
  for (const [i, thigh] of [J.THIGH_R, J.THIGH_L].entries()) {
    const hz = i ? 1.27 : 1.43;
    const at = TAU * (hz * t + 0.12 * D(20 + i, 0.9)) + (i ? 2.6 : 0.3) + seed;
    const far = fight * (i ? 0.62 : 0.55) * (1 + 0.3 * D(22 + i, 0.8));
    rot[thigh] = mul(
      axis(Y, i ? 0.1 : -0.12),
      mul(
        axis(Z, (i ? -1 : 1) * (0.1 + 0.08 * D(24 + i, 1.1))),
        axis(X, 0.36 + 0.5 * up + far * Math.sin(at) + 0.2 * choke),
      ),
    );
    rot[thigh + 1] = axis(
      X,
      -(0.5 + 0.4 * far * (1 + Math.sin(at - 1.1)) + 0.25 * choke + 0.4 * up),
    );
    rot[thigh + 2] = axis(X, -0.45 + 0.24 * Math.sin(at - 1.9) - 0.1 * D(26 + i, 1.4));
    rot[thigh + 3] = axis(X, 0.15 * Math.sin(at - 2.3));
  }
  // His throat in the fist: under his jaw, his neck's middle a little behind its palm.
  const toward = turn(axis(Y, q.yaw), [0, 0, 1]);
  const to = add(grip, [toward[0] * HELD.behind, HELD.under, toward[2] * HELD.behind]);
  let s = solve(q);
  for (let i = 0; i < 4; i++) {
    const pos = own?.(s, q) ?? s.pos;
    const neck = mix(pos[J.NECK], pos[J.HEAD], 0.45);
    const off = turn(axis(Y, -q.yaw), sub(to, neck));
    if (Math.hypot(...off) < 0.003) {
      break;
    }
    q.hips = add(q.hips, off);
    s = solve(q);
  }
  // Both hands on the arm that holds him, clawing at it in turn.
  const way = unit(sub(elbow, wrist));
  const side = turn(axis(Y, q.yaw), X);
  for (const [i, arm] of [J.ARM_R, J.ARM_L].entries()) {
    const sd = i ? -1 : 1;
    const slip = 0.025 * fight * D(30 + i, 2.3);
    const at = add(add(wrist, way.map(v => v * (HELD.on[i] + slip)) as Vec3), [
      0,
      -0.02 + 0.015 * D(32 + i, 2),
      0,
    ]);
    const pole: Vec3 = [sd * side[0] * 0.8, -1, sd * side[2] * 0.8];
    let goal = at;
    for (let n = 0; n < (own ? 4 : 1); n++) {
      const g = way.map(v => -v) as Vec3;
      wield(q, s, arm, goal, sd > 0 ? g : g, pole);
      s = solve(q);
      if (own) {
        goal = add(goal, sub(add(at, sub(s.pos[arm + 2], goal)), own(s, q)[arm + 2]));
      }
    }
  }
  return q;
};

/** `a` on the way to `b`, `w` of it (0 to 1). */
export const swung = (a: Pose, b: Pose, w: number): Pose => {
  const k = ease(w);
  if (k >= 1) {
    return b;
  }
  const turned = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  return {
    ...a,
    yaw: a.yaw + turned * k,
    hips: a.hips.map((v, i) => v + (b.hips[i] - v) * k) as Vec3,
    rot: a.rot.map((r, j) => slerp(r, b.rot[j], k)),
  };
};
