// The xenomorph's prey as a body under a weight, laid over clutched(): he staggers as it lands on
// him, his back arches and is wrenched with each of its pulls, his knees give and catch him, his arms
// push one after the other and tire.
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import type { Pose } from '../../rig';
import { spine } from './back';
import type { Spine } from './back';
import { drift, ring, swell, tremble } from './flex';
import { clamp, ease, off } from './helpers';
import { IN, KILL, pull, shove } from './wrestle';

/** His back: away from what leaps at him, folded by its weight, then arched back under it. */
const BACK: Spine = [
  [14, 0, 0],
  [23, 0.3, 0],
  [33, -0.5, 0.05],
  [41, 0.15, -0.05],
  [52, -0.3, 0.05],
  [78, -0.4, -0.05],
  [103, -0.15, 0],
  [IN, -0.35, 0, true],
  [KILL + 10, -0.4, 0],
];

/** The ticks his left foot goes back on to catch him, and how far (metres). */
const [FROM, TO, STEP] = [34, 43, 0.2];

/** The prey's `pose` (clutched()) `e` ticks into the kill, the share `w` of it. */
export const throes = (pose: Pose, e: number, v: number, w: number): Pose => {
  if (w <= 0 || e <= BACK[0][0] - 4) {
    return pose;
  }
  const [r, , f] = basis(pose.yaw, 0);
  const [side, down] = pull(e - 1, v);
  const push = shove(e, v);
  const tired = ease(clamp((e - 70) / 45));
  const u = clamp((e - FROM) / (TO - FROM));
  // His knees give as it lands on him, then under each pull, further each time, and catch him.
  const sag =
    0.07 * swell(e, 33, 40, 41, 52) +
    0.035 * down * (1 + tired) +
    0.05 * tired +
    0.05 * swell(e, IN - 2, IN + 2, KILL + 20, KILL + 30) -
    0.03 * push;
  const back = 0.07 * ease(clamp((e - 30) / 12)) + 0.02 * down - 0.04 * push;
  // One arm pushes as the other gets a new hold; then they slip down its chest.
  const arm = (sd: number): Vec3 => {
    const own = shove(e + 3 * sd, v);
    const late = ease(clamp((e - (sd > 0 ? 84 : 98)) / 16));
    const slip = swell(e, 60 + 12 * sd, 64 + 12 * sd, 66 + 12 * sd, 72 + 12 * sd);
    return off(
      [0, 0, 0],
      r,
      f,
      sd * (0.06 * slip + 0.04 * late) + 0.008 * tremble(e, v, sd),
      0.03 * own - 0.06 * slip - 0.03 * late,
      0.05 * own - 0.07 * slip - 0.16 * late + 0.02 * drift(e, v, sd),
    );
  };
  return spine(pose, BACK, e, w, {
    breath: 0.05 * drift(e, v, 5) * swell(e, 36, 46, 100, 110),
    // Pulled to its right is to his left: they face.
    also: x => {
      const [s, d] = pull(x - 2, v);
      return [0.22 * d - 0.35 * shove(x, v), 0.3 * s];
    },
    twist: 0.3 * pull(e - 3, v)[0] + 0.12 * ring(e, 36, 20),
    shift: [-0.05 * side * w, -sag * w, back * w],
    move: new Map([
      [J.THIGH_L, off([0, 0, 0], r, f, 0, -STEP * ease(u), 0.28 * u * (1 - u))],
      [J.ARM_L, arm(-1)],
      [J.ARM_R, arm(1)],
    ]),
  });
};
