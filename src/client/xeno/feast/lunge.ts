// The swordsman of the katana's execution: his legs under his cuts, and his trunk after them.
import { inv } from '../../body/constants';
import { reach } from '../../body/reach';
import { basis } from '../../mesh';
import { JOINT as J, axis, mul, solve } from '../../rig';
import type { Pose } from '../../rig';
import { spine } from './back';
import type { Grip } from './back';
import { axes } from '../../katana/sword';
import { drift, ring, swell, tremble } from './flex';
import { along, off, X } from './helpers';
import { lerp } from '../../shape/vec';
import { home, top, down, LUNGE, BACK, LEVEL, DRAWN, ASIDE } from './data/lunge';
export { LUNGE } from './data/lunge';

/** LUNGE as along() reads it, its two strikes hard. */
const STEPS = LUNGE.map(([t, ...v], i) => [t, v, i == 3 || i == 10] as [number, number[], boolean]);

/**
 * The swordsman's weight, laid over LUNGE: his hips across from his feet (metres) onto the front
 * leg as the thrust stays in, onto the back one under the raised blade, past the front one behind
 * the cut. None of it as the blade lands.
 */
const weight = (e: number, v: number): number =>
  0.035 * swell(e, home, home + 6, home + 8, home + 18) -
  0.04 * swell(e, home + 18, top, top + 6, down - 5) +
  0.012 * drift(e, v, 1) * swell(e, home + 18, top, top + 6, down - 5) +
  0.05 * swell(e, down, down + 8, down + 12, down + 30);

/** The swordsman's `pose` `e` ticks into the katana's execution (past EXEC.TICKS after the kill): his hips and his right foot on LUNGE, the left where it stands. */
export const lunge = (pose: Pose, e: number, v = 0): Pose => {
  const [fwd, sink, step, up] = along(STEPS, e, (a, b, u) => a.map((v, j) => lerp(v, b[j], u)));
  const side = weight(e, v);
  // The hips go ahead as he leans back under the raised blade, and on down after the cut.
  const ahead = 0.06 * swell(e, top - 12, top - 1, top + 4, down - 8);
  const deep = 0.06 * swell(e, down, down + 7, down + 10, down + 28);
  if (!(fwd || sink || step || up || side)) {
    return pose;
  }
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  const [r, , f] = basis(q.yaw, 0);
  const was = solve(q);
  q.hips = [q.hips[0] + side, q.hips[1] - sink - deep, q.hips[2] - fwd - ahead];
  const moved = solve(q);
  const to = (j: number, a: number, h: number) =>
    reach(q, moved, j, off(was.pos[j + 2], r, f, 0, a, h), [f[0], 0.3, f[2]]);
  to(J.THIGH_L, 0, 0);
  // A step leaves the floor as soon as it moves.
  to(J.THIGH_R, step, Math.sqrt(Math.max(up, 0) * 0.06));
  // The soles as they lay, whatever the shins do over them.
  const now = solve(q);
  for (const j of [J.THIGH_L, J.THIGH_R]) {
    q.rot[j + 2] = mul(inv(now.rot[j + 1]), was.rot[j + 2]);
  }
  return q;
};

/** How far the swordsman's chest bends forward (or back, under 0) over his cuts on tick `e`, radians. */
const pitch = (e: number, v: number): number => {
  const hold = swell(e, top - 4, top + 2, down - 13, down - 5);
  return (
    // Thrown forward as his dash stops.
    0.18 * swell(e, 16, 21, 22, 30) -
    // The thrust stopped by the body, then the blade pulled out of it, and it comes at once.
    0.16 * ring(e, home, 14) -
    0.22 * swell(e, home + 5, home + 11, home + 12, home + 20) +
    0.16 * ring(e, home + 13, 14) -
    // Carried back by the blade as it stops over his head.
    0.1 * swell(e, top - 12, top - 1, top, top + 9) -
    hold * (0.03 + 0.04 * drift(e, v) + 0.01 * tremble(e, v)) -
    // A breath in, and the cut.
    0.07 * swell(e, down - 18, down - 10, down - 9, down - 4) +
    // Past the neck, down after the blade, and up again as he breathes out.
    0.1 * swell(e, down, down + 6, down + 8, down + 26) -
    0.07 * ring(e, down + 20, 20)
  );
};

/**
 * The swordsman's `pose`, the katana in his hands, `e` ticks into the execution: his trunk and the
 * blade with it go past where his cuts stop, settle, and shake as they are held; the head keeps on
 * his victim, a little late. Nothing of it as the blade lands (brandish() puts it there).
 */
export const follow = (pose: Pose, e: number, v = 0): Pose => {
  const [bend, late] = [pitch(e, v), pitch(e - 3, v)];
  const roll =
    0.05 * ring(e, home + 8, 20) -
    0.05 * swell(e, top - 8, top, top + 2, down - 6) * (1 + 0.5 * drift(e, v, 2)) +
    0.07 * ring(e, down, 26);
  const twist = 0.1 * ring(e, home, 18) - 0.12 * ring(e, down, 28);
  if (e <= BACK[0][0] - 4 || e >= BACK.at(-1)![0] + 3) {
    return pose;
  }
  const rot = pose.rot.slice();
  const tilt = (j: number, k: number) =>
    (rot[j] = mul(
      rot[j],
      mul(axis(X, -k * bend), mul(axis([0, 0, 1], k * roll), axis([0, 1, 0], k * twist))),
    ));
  tilt(J.SPINE, 0.5);
  tilt(J.CHEST, 0.5);
  rot[J.NECK] = mul(rot[J.NECK], mul(axis([0, 0, 1], -0.7 * roll), axis(X, 0.7 * late)));
  // Once through the neck the blade stays level over his legs, and does not go down into them.
  const over = swell(e, down, down + 2, down + 8, down + 24);
  const edge = over && axes(solve({ ...pose, rot }).rot[J.HAND_R])[2][1];
  const lift = over * Math.max(LEVEL - Math.asin(edge), 0);
  const [r, , f] = basis(pose.yaw, 0);
  const grip: Grip | undefined = over
    ? [mul(axis([0, 1, 0], ASIDE * over), axis(r, lift)), off([0, 0, 0], r, f, 0, -DRAWN * over, 0)]
    : undefined;
  const breath = 0.08 * drift(e, v, 8) * swell(e, top - 4, top + 4, down - 12, down - 4);
  return spine({ ...pose, rot }, BACK, e, 1, { breath, grip });
};
