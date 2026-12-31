// The leader's legs: his feet flat on the deck where he put them down, and the steps of his turns (data.ts STEPS), whatever his hips do.
import { inv } from '../../body/constants';
import { kneePole, limb, roll as onto } from '../../gait/maths';
import { add, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { drift } from '../../ready/life';
import { JOINT as J, axis, mul, solve, turn } from '../../rig';
import type { Pose } from '../../rig';
import { ease, span } from '../../shape/ease';
import { FACING, PLACE, STANCE, STEP, STEPS } from './data';

const RAD = Math.PI / 180;
const Y: Vec3 = [0, 1, 0];

/** Where a foot stands for the facing `yaw` (degrees), and the way its toes point, radians, in the model's frame. */
const footFor = (foot: 'rail' | 'free', yaw: number, sd: number): [Vec3, number] => {
  const { out, ahead, toes } = STANCE[foot];
  const a = sd * yaw * RAD;
  const [c, n] = [Math.cos(a), Math.sin(a)];
  // His right as he faces, and ahead.
  const r = sd * (foot === 'free' ? out : -out);
  return [
    [sd * PLACE.across + r * c - ahead * n, 0.06, PLACE.back - r * n - ahead * c],
    a + sd * (foot === 'free' ? -toes : toes) * RAD,
  ];
};

/** His legs under the hips of `q` at `s` seconds, each foot flat where it was put down, or on its way. */
export const planted = (q: Pose, s: number, sd: number, yaw: number): void => {
  const at = solve(q);
  const across = turn(at.rot[J.PELVIS], [1, 0, 0]);
  for (const [foot, thigh, n] of [
    ['rail', sd > 0 ? J.THIGH_L : J.THIGH_R, sd > 0 ? -1 : 1],
    ['free', sd > 0 ? J.THIGH_R : J.THIGH_L, sd > 0 ? 1 : -1],
  ] as const) {
    let [to, fy] = footFor(foot, FACING.troops, sd);
    let tip = 0;
    for (const [which, a, b, face] of STEPS) {
      if (which !== foot || s <= a) {
        continue;
      }
      const u = ease(span(s, a, b));
      const [next, ny] = footFor(foot, face, sd);
      const k = Math.sin(Math.PI * u);
      to = add(mix(to, next, u), [0, STEP.up * k, 0]);
      fy += (ny - fy) * u;
      // Off on its ball, down on its heel.
      tip = STEP.toes * RAD * Math.sin(2 * Math.PI * u) * -1;
    }
    // The knees are never still under him, and the heel of the free foot eases as his weight leaves it.
    const [knee, heel] = [7 * drift(s, 81 + n, 0.61) * RAD, foot === 'free' ? 5 : 2.5];
    tip -= heel * Math.max(0, 0.5 + drift(s, 91 + n, 0.55)) * RAD;
    const [on, up] = onto(tip);
    const nose: Vec3 = [-Math.sin(fy), 0, -Math.cos(fy)];
    const ankle: Vec3 = [to[0] + nose[0] * on, to[1] + up, to[2] + nose[2] * on];
    const hip = at.pos[thigh];
    const [a, b] = limb(
      hip,
      ankle,
      turn(axis(Y, knee), kneePole(across, sd * yaw * RAD, fy, n, hip, ankle)),
    );
    q.rot[thigh] = mul(inv(at.rot[J.PELVIS]), a);
    q.rot[thigh + 1] = mul(inv(a), b);
    q.rot[thigh + 2] = mul(inv(b), mul(axis(Y, fy), axis([1, 0, 0], tip)));
    // The toes give under his weight as it moves.
    q.rot[thigh + 3] = axis(
      [1, 0, 0],
      Math.max(-tip, 0) + (1.6 + 1.6 * drift(s, 71 + n, 0.7)) * RAD,
    );
  }
};
