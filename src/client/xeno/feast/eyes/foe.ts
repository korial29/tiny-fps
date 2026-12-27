// The xeno's prey as his killer alone sees him (Renderer.pin()): the feast's pose with his arms low
// against its flanks, clear of his face and of its claws, his gun let go of (soldier/loose.ts). The
// others see the feast's own (feast/throes.ts). Pure, no DOM.
import { reach, shrug } from '../../../body/reach';
import { way } from '../../../glory/figure';
import type { Stage } from '../../../glory/figure';
import { at } from '../../../glory/track';
import { add, mix } from '../../../mesh';
import { IDENTITY, JOINT as J, slerp, solve } from '../../../rig';
import type { Pose } from '../../../rig';
import { drift, tremble } from '../flex';
import { shove } from '../wrestle';
import { PUSH, PUSHING } from './data';

/** His drawn `pose`, `e` ticks into the kill of seed `v`, `g` the way to him. */
export const pushing = (pose: Pose, e: number, v: number, g: Stage): Pose => {
  const w = at(PUSHING, e);
  if (Math.max(...w) <= 0) {
    return pose;
  }
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  let s = solve(pose);
  [J.ARM_L, J.ARM_R].forEach((arm, i) => {
    if (w[i] <= 0) {
      return;
    }
    // He faces it: his left is on its right.
    const sd = i ? -1 : 1;
    const [out, near, up] = PUSH.at[i];
    const own = shove(e + 3 * sd, v);
    const goal = add(
      s.pos[arm],
      way(g, [
        sd * (out + 0.03 * drift(e, v, 120 + i)),
        -(near + 0.07 * own + 0.012 * tremble(e, v, 122 + i)),
        up + 0.05 * own + 0.035 * drift(e, v, 124 + i),
      ]),
    );
    // His shoulder gives with the push.
    const to = mix(s.pos[arm + 2], goal, w[i]);
    const was = q.rot[arm - 1];
    shrug(q, s, arm, to);
    q.rot[arm - 1] = slerp(was, q.rot[arm - 1], w[i]);
    s = solve(q);
    reach(q, s, arm, to, way(g, [sd * PUSH.pole[0], 0.2, PUSH.pole[1]]));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], IDENTITY, PUSH.wrist * w[i]);
  });
  return q;
};
