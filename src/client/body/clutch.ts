// The own hands of a red the Jarl holds up by the throat, as he sees them: both on the wrist that
// chokes him, as the others see him (jarl/acts/held.ts), clawing at it in turn.
import { drift } from '../dictator/acts/life';
import type { Stood } from '../jarl/state';
import { add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';
import { CLUTCH } from './data/clutch';
import { wield } from './wield';

/** `q` with both hands on the arm told by `by`, and the curl of its fingers written into `curls`. */
export const clutch = (q: Pose, by: Stood, yaw: number, curls: number[]): void => {
  const w = ease(clamp(by.t / CLUTCH.takes));
  const way = unit(sub(by.elbow, by.wrist));
  const side = turn(axis([0, 1, 0], yaw), [1, 0, 0]);
  const was = q.rot.slice();
  for (const [i, arm] of [J.ARM_R, J.ARM_L].entries()) {
    const D = (c: number, rate: number) => drift(by.t, 260 + 10 * i + c, rate);
    const on = CLUTCH.on[i] + CLUTCH.slip * D(0, 2.1);
    const at = add(add(by.wrist, way.map(v => v * on) as Vec3), [0, CLUTCH.rise * D(1, 1.7), 0]);
    const sd = i ? -1 : 1;
    const pole: Vec3 = [sd * side[0] * CLUTCH.out, -1, sd * side[2] * CLUTCH.out];
    wield(q, solve(q), arm, at, way.map(v => -v) as Vec3, pole);
    for (const j of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(was[j], q.rot[j], w);
    }
    // They tighten and slip, never both at once.
    const hold = CLUTCH.curl + CLUTCH.work * D(2, 1.9);
    curls[1 - i] += (hold - curls[1 - i]) * w;
  }
};
