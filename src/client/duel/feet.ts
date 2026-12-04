// The feet of one in a saber lock: braced apart, dug in where they are, a short step at a time when
// the two push each other along. Pure.
import { reach } from '../body/reach';
import { inv } from '../body/constants';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solve } from '../rig';
import type { Pose } from '../rig';
import { smooth } from './clinch';
import type { Foot } from './clinch';

/** Where each foot braces from under the body: to the right, ahead, how far its heel is off the floor (radians) and how far it is turned out. */
const BRACE = [
  [-0.17, -0.36, 0.5, 0.45],
  [0.16, 0.2, 0, -0.1],
];
/** Metres a foot lets itself be pulled off its place before it steps, the seconds of a step and how high it goes. */
const [SLACK, STEP, LIFT] = [0.11, 0.17, 0.05];
/** The ankle's height over the floor, the foot flat, and how far ahead of it the ball is, metres (rig.ts REST). */
const [ANKLE, BALL] = [0.06, 0.13];

/** The feet `f` (left, right) kept under a body at (x, z) heading `way`, `s` the way it is pushed (-1 to 1), `t` seconds into it. */
export const shuffle = (
  f: Foot[],
  x: number,
  z: number,
  way: [number, number],
  s: number,
  t: number,
  dt: number,
) => {
  BRACE.forEach(([across, on], i) => {
    // Never at rest: each foot looks for a better hold. The back one goes further back to drive, the
    // front one further out when he is driven back.
    const ahead =
      on + 0.05 * Math.sin(t * 2.7 + 2.2 * i) + (i ? -0.08 : -0.2) * Math.max(s, i ? -1 : 0);
    const side = across + 0.04 * Math.sin(t * 2.1 + 1.3 * i);
    const [tx, tz] = [x + way[0] * ahead - way[1] * side, z + way[1] * ahead + way[0] * side];
    f[i] ??= { x: tx, z: tz, fx: tx, fz: tz, t: -1 };
    const o = f[i];
    if (o.t < 0 && Math.hypot(tx - o.x, tz - o.z) > SLACK && !(f[1 - i]?.t >= 0)) {
      [o.t, o.fx, o.fz] = [0, o.x, o.z];
    }
    if (o.t >= 0) {
      o.t += dt;
      const k = smooth(Math.min(o.t / STEP, 1));
      [o.x, o.z] = [o.fx + (tx - o.fx) * k, o.fz + (tz - o.fz) * k];
      o.t = o.t >= STEP ? -1 : o.t;
    }
  });
};

/**
 * The legs of `q` on the feet `f`, which stand at height `floor`; `scale` is the body's size to a
 * man's round `at` (the Hunter's joints are drawn from a runner's, hunterPose()).
 */
export const brace = (q: Pose, f: Foot[], floor: number, at: Vec3, scale: number) => {
  const s = solve(q);
  const flat = axis([0, 1, 0], q.yaw);
  const [sn, cs] = [Math.sin(q.yaw), Math.cos(q.yaw)];
  [J.THIGH_L, J.THIGH_R].forEach((j, i) => {
    const heel = BRACE[i][2];
    const o = f[i];
    const lift = o.t < 0 ? 0 : LIFT * Math.sin(Math.PI * Math.min(o.t / STEP, 1));
    // The heel up, the ankle goes over the ball.
    const on = BALL * (1 - Math.cos(heel));
    const to: Vec3 = [
      at[0] + (o.x - at[0]) / scale - sn * on,
      floor + ANKLE + lift + BALL * Math.sin(heel),
      at[2] + (o.z - at[2]) / scale - cs * on,
    ];
    const out = i ? 0.25 : -0.35;
    reach(q, s, j, to, [-sn + cs * out, 0.1, -cs - sn * out]);
    const shin = solve(q).rot[j + 1];
    q.rot[j + 2] = mul(
      inv(shin),
      mul(flat, mul(axis([0, 1, 0], BRACE[i][3]), axis([1, 0, 0], -heel))),
    );
    q.rot[j + 3] = axis([1, 0, 0], heel);
  });
};
