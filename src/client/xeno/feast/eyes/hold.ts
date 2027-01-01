// The killer's own body under the led eye (lead.ts): the feast's pose as the others see it, hung from
// the eye by its neck, its claws open in the view, then on its prey's shoulders as he is drawn, its
// feet where they have him. Pure, no DOM.
import { clamp } from '../../../../shared/maths/clamp';
import { TAU } from '../../../../shared/physics';
import { ik, reach, shrug } from '../../../body/reach';
import { seat } from '../../../body/wield';
import { frame } from '../../../gait/maths';
import { way } from '../../../glory/figure';
import type { Stage } from '../../../glory/figure';
import { at, over } from '../../../glory/track';
import { add, basis, cross, mix, sub, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, axis, mul, slerp, solve } from '../../../rig';
import type { Pose } from '../../../rig';
import { dist } from '../../../body/constants';
import { drift, tremble } from '../flex';
import { wrap } from '../helpers';
import { GRIP, HOLD, LOOSED, NAPE, OPEN, TURNS, TWIST } from './data';
import type { Led } from './lead';

const D = TAU / 360;

/** The feast's `pose` with its neck under the eye `l`, `his` the prey's joints as drawn; `ahead` what its
 * trunk goes to a hand short of him, metres at most. */
export const holding = (
  pose: Pose,
  l: Led,
  e: number,
  v: number,
  g: Stage,
  his?: readonly Vec3[],
  ahead: number = TWIST.ahead,
) => {
  const was = solve(pose);
  // Its hands off him, it turns with its look: its arms never reach across the lens.
  const loose = 1 - (his ? Math.max(at(HOLD[0], e)[0], at(HOLD[1], e)[0]) : 0);
  const by = TURNS * loose * wrap(l.yaw - g.yaw);
  const faced: Stage = { o: g.o, yaw: g.yaw + by };
  const [r, u, f] = basis(l.yaw, l.pitch);
  const [back, under] = NAPE;
  const neck = add(l.at, way(faced, [0, -back, -under]));
  const about = solve({ ...pose, yaw: pose.yaw + by });
  const q: Pose = {
    ...pose,
    yaw: pose.yaw + by,
    at: add(pose.at, sub(neck, about.pos[J.NECK])),
    rot: pose.rot.slice(),
  };
  const hands = (
    [
      [J.ARM_L, -1, J.ARM_R],
      [J.ARM_R, 1, J.ARM_L],
    ] as const
  ).map(([arm, sd, his_], i) => {
    const [x, y, z] = at(OPEN, e).map((a, c) => a + 0.02 * drift(e, v, 100 + 7 * i + c));
    const free = add(l.at, [0, 1, 2].map(c => sd * x * r[c] + z * u[c] + y * f[c]) as Vec3);
    const w = his ? at(HOLD[i], e)[0] : 0;
    const [out, near, up] = GRIP.at;
    const grip = his
      ? add(
          his[his_],
          way(g, [
            sd * out,
            -near,
            up + 0.004 * tremble(e, v, 5 + i) + 0.008 * drift(e, v, 108 + i),
          ]),
        )
      : free;
    return { arm, sd, w, to: mix(free, grip, w) };
  });
  let s = solve(q);
  // His shoulder twisted away: its own goes after it, and its trunk when both are far.
  const [l1, r1] = hands.map(({ arm, w, to }) => {
    const long = dist(s.pos[arm], s.pos[arm + 1]) + dist(s.pos[arm + 1], s.pos[arm + 2]);
    return w * Math.max(0, dist(s.pos[arm], to) - 0.97 * long);
  });
  q.at = add(q.at, way(g, [0, Math.min(ahead, (l1 + r1) / 1.5), 0]));
  const twist = clamp(TWIST.per * (r1 - l1), -TWIST.most, TWIST.most);
  q.rot[J.SPINE] = mul(q.rot[J.SPINE], axis([0, 1, 0], twist));
  s = solve(q);
  for (const h of hands) {
    shrug(q, s, h.arm, h.to);
  }
  s = solve(q);
  for (const { arm, sd, w, to } of hands) {
    // The elbows down and out, more out as it holds him.
    const pole = way(faced, [sd * (0.7 + 0.3 * w), -0.25, -0.9]);
    const a = s.pos[arm];
    const [elbow, wrist] = ik(
      a,
      to,
      pole,
      dist(a, s.pos[arm + 1]),
      dist(s.pos[arm + 1], s.pos[arm + 2]),
    );
    const v2 = unit(sub(wrist, elbow));
    // Loose, the palm half down on the forearm's line; on him, over his shoulder and dug in.
    const palm = (d: Vec3) => {
      const side = unit(cross(d, [0, 1, 0]));
      return frame(mix([0, 0, 0], cross(side, d), sd), d);
    };
    const dug = basis(g.yaw + sd * GRIP.in * D, -(GRIP.down + 5 * drift(e, v, 112 + arm)) * D)[2];
    seat(
      q,
      s.rot[arm - 1],
      arm,
      a,
      elbow,
      wrist,
      pole,
      slerp(palm(v2), palm(unit(mix(dug, v2, GRIP.wrist))), w),
    );
  }
  // Its feet where the others see them on him; its legs as they go when it hops off.
  const loosed = over(LOOSED, e);
  for (const thigh of [J.THIGH_L, J.THIGH_R]) {
    const sd = thigh === J.THIGH_L ? -1 : 1;
    reach(q, s, thigh, was.pos[thigh + 2], way(g, [0.5 * sd, 1, 0.4]), true);
    for (let j = thigh; j <= thigh + 2; j++) {
      q.rot[j] = slerp(q.rot[j], pose.rot[j], loosed);
    }
  }
  return q;
};
