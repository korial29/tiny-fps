// The whole body in the throw of a bomb, as the others see it: coiled away from the throw on the
// back leg, then the hips, the chest and the head through it in turn, folded over the front leg by
// the follow-through, leaning to the sash for the next one and up again. The feet stay where they
// are; the arm is throwArm()'s.
import { reach } from '../../body/reach';
import { inv } from '../../body/constants';
import { ease } from '../../gun/reload';
import { basis, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve } from '../../rig';
import type { Pose } from '../../rig';
import type { Throw } from '../throw';

/** The coil (-1) and the follow-through (1) at each time from the click, for a release at 0.25 s; and the lean to the sash. */
const SWING = [
  [0, 0],
  [0.14, -1],
  [0.18, -0.96],
  [0.27, 0.6],
  [0.36, 1],
  [0.46, 0.9],
  [0.72, 0.16],
  [0.88, -0.05],
  [1.02, 0],
];
const SASH = [
  [0.42, 0],
  [0.64, 1],
  [0.7, 1],
  [0.95, 0],
];
/** How long each joint comes before (hips) or after (chest, head) the swing, seconds. */
const LEAD = { hips: 0.025, spine: 0.005, chest: -0.012, head: -0.03 };
/** How far each turns about the body's up and folds forward, coiled and through (radians). */
const TURN = { hips: [0.34, 0.3], spine: [0.2, 0.2], chest: [0.34, 0.26] };
const FOLD = { hips: [0.02, 0.1], spine: [0.1, 0.2], chest: [0.12, 0.24] };
/** Where the hips go, coiled and through (right, up, ahead; m), and how far the trunk leans to the sash. */
const HIPS: Vec3[] = [
  [0.02, -0.03, -0.06],
  [-0.03, -0.06, 0.1],
];
const LEAN = 0.16;
/** The underhand toss takes the body less. */
export const GENTLE = 0.5;

const along = (keys: number[][], t: number): number => {
  const i = keys.findIndex(([at]) => at > t);
  if (i < 1) {
    return keys[i < 0 ? keys.length - 1 : 0][1];
  }
  const [[a, v], [b, w]] = [keys[i - 1], keys[i]];
  return v + (w - v) * ease((t - a) / (b - a));
};

/** The coil (-1 to 0) and the follow-through (0 to 1) of the throw `th`. */
export const swingOf = (th: Throw): number => th.w * along(SWING, th.since);

/** `pose` with the body in the throw `th`, `k` of the way. */
export const throwBody = (pose: Pose, th: Throw, k = 1): Pose => {
  const w = th.w * k;
  if (w < 0.002) {
    return pose;
  }
  const at = (lead: number) => w * along(SWING, th.since + lead);
  const side = (c: number, [back, through]: number[]) => c * (c < 0 ? back : through);
  const lean = w * along(SASH, th.since);
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  const was = solve(q);
  let [yaw, pitch] = [0, 0];
  // Turned away (right) coiled, left through; folded back, then forward: a forward fold is down -x.
  const bend = (j: number, c: number, turn: number[], fold: number[], roll: number) => {
    const [y, p] = [side(c, turn), -side(c, fold)];
    [yaw, pitch] = [yaw + y, pitch + p];
    const r = mul(axis([0, 1, 0], y), mul(axis([1, 0, 0], p), axis([0, 0, 1], roll)));
    q.rot[j] = mul(r, q.rot[j]);
  };
  const h = at(LEAD.hips);
  bend(J.PELVIS, h, TURN.hips, FOLD.hips, 0);
  bend(J.SPINE, at(LEAD.spine), TURN.spine, FOLD.spine, -lean * LEAN);
  bend(J.CHEST, at(LEAD.chest), TURN.chest, FOLD.chest, -lean * LEAN);
  // The eyes stay on the mark, the head a moment late.
  const late = at(LEAD.head) / (Math.abs(h) > 0.05 ? h : 1);
  const keep = Math.min(1, Math.max(0.7, late)) * 0.5;
  for (const j of [J.NECK, J.HEAD]) {
    const back = mul(axis([1, 0, 0], -pitch * keep * 0.9), axis([0, 1, 0], -yaw * keep));
    q.rot[j] = mul(back, q.rot[j]);
  }
  const [x, y, z] = mix([0, 0, 0], HIPS[+(h > 0)], Math.abs(h));
  q.hips = [q.hips[0] + x, q.hips[1] + y, q.hips[2] - z];
  // The feet where they were, the soles as they lay.
  const moved = solve(q);
  const f = basis(q.yaw, 0)[2];
  for (const j of [J.THIGH_L, J.THIGH_R]) {
    reach(q, moved, j, was.pos[j + 2], [f[0], 0.3, f[2]]);
  }
  const now = solve(q);
  for (const j of [J.THIGH_L, J.THIGH_R]) {
    q.rot[j + 2] = mul(inv(now.rot[j + 1]), was.rot[j + 2]);
  }
  return q;
};
