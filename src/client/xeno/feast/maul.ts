// The xenomorph as an animal in its glory kill, laid over seize(), chew() and crouch(): its back coils
// and whips, its weight goes from one gripping foot to the other, its claws slip and dig in again, its
// tail swings against all of it. After the kill it lands, and stays over him, still but for its breath.
import { basis, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve } from '../../rig';
import type { Pose } from '../../rig';
import { spine } from './back';
import type { Spine } from './back';
import { breathe, drift, ring, swell } from './flex';
import { X, clamp, ease, off } from './helpers';
import type { Lash } from '../tail';
import { IN, KILL, pull, shove } from './wrestle';

/** The tick it lands on, off him; the ones it is done eating and its crouch is over on. */
const [LAND, FED, END] = [KILL + 30, KILL + 132, KILL + 204];

/**
 * Its back: coiled at the end of its dash, thrown out at him, closed on him; drawn up and back like a
 * spring, then the bite, from the pelvis to the teeth; pushed off him, gathered, folded as it lands.
 */
const BACK: Spine = [
  [8, 0, 0],
  [16, 0.5, 0],
  [25, -0.45, 0],
  [36, 0.45, 0],
  [47, 0.05, 0],
  [90, -0.15, 0.06],
  [102, -0.65, 0.12],
  [IN, 0.55, 0, true],
  [KILL, 0.35, 0.25],
  [KILL + 7, -0.35, 0],
  [KILL + 20, 0.35, 0],
  [LAND, 0.2, 0],
  [LAND + 8, 0.5, 0],
  // Then still over him (the user, 2026-12-03: its tearing at him read as spasms).
  [LAND + 44, 0.2, 0],
  [FED, 0.1, 0],
  [END, 0, 0],
];

/** The ticks each limb lets go on, and takes hold again a little on: its feet climb, its claws dig in. */
const GRIPS: [number, number][] = [
  [J.THIGH_R, 51],
  [J.ARM_L, 60],
  [J.THIGH_L, 84],
  [J.ARM_R, 74],
];

/** How its weight goes, to its right, on tick `e`. */
const weight = (e: number, v: number): number =>
  0.8 * pull(e, v)[0] +
  0.5 * drift(e, v) * swell(e, 34, 44, 98, 110) +
  // Hardly, as it eats and watches.
  0.25 * breathe(e, v) * swell(e, LAND, LAND + 20, END - 30, END);

/** Where its claws and its feet hold him, by its limb: his own joints on that side. */
const HOLDS: [number, number, number][] = [
  [J.ARM_L, J.ARM_R, J.ARM_R],
  [J.ARM_R, J.ARM_L, J.ARM_L],
  [J.THIGH_L, J.THIGH_R, J.SHIN_R],
  [J.THIGH_R, J.THIGH_L, J.SHIN_L],
];

/** The xenomorph's `pose` `e` ticks into the kill and on past it, the share `w` of it; `him`: its prey's joints as last drawn. */
export const maul = (pose: Pose, e: number, v: number, w: number, him?: Vec3[]): Pose => {
  if (w <= 0 || e <= BACK[0][0] - 4 || e >= END) {
    return pose;
  }
  const [r, , f] = basis(pose.yaw, 0);
  const down = pull(e, v)[1];
  const on = swell(e, 30, 38, KILL, KILL + 8);
  const move = new Map<number, Vec3>();
  for (const [j, at] of GRIPS) {
    const from = at + 3 * Math.sin(9 * v + at);
    const leg = j == J.THIGH_L || j == J.THIGH_R;
    const sd = j == J.THIGH_L || j == J.ARM_L ? -1 : 1;
    // It slips down him, then comes off and is slammed back in.
    const slip = swell(e, from, from + 4, from + 5, from + 9);
    const lift = swell(e, from + 4, from + 8, from + 8.5, from + 12);
    move.set(
      j,
      off(
        [0, 0, 0],
        r,
        f,
        sd * (leg ? 0.03 : 0.1) * lift,
        -(leg ? 0.06 : 0.12) * lift,
        (leg ? -0.11 : -0.07) * slip + (leg ? 0.06 : 0.14) * lift,
      ),
    );
  }
  const was = solve(pose);
  if (him && on) {
    for (const [j, a, b] of HOLDS) {
      // Over his shoulders, and on top of his thighs.
      const at = mix(him[a], him[b], a == b ? 0 : j == J.THIGH_R ? 0.45 : 0.7);
      const to = a == b ? off(at, r, f, 0, 0.04, 0.07) : off(at, r, f, 0, -0.2, 0.13);
      move.set(j, move.get(j)!.map((c, i) => c + on * (to[i] - was.pos[j + 2][i])) as Vec3);
    }
  }
  // Both legs drawn up under it over its hop.
  const tuck = swell(e, KILL + 8, KILL + 17, KILL + 18, LAND);
  for (const [j, k] of [
    [J.THIGH_L, 0.24],
    [J.THIGH_R, 0.17],
  ]) {
    move.set(j, off(move.get(j)!, r, f, 0, -1.2 * k * tuck, 0.7 * k * tuck));
  }
  const push = shove(e - 1, v);
  const shift: Vec3 = [
    0.06 * weight(e, v),
    // Pulled down on him, up between; its legs take its fall.
    -0.04 * down +
      0.05 * swell(e, 84, 100, 103, IN) -
      0.07 * swell(e, IN - 8, IN, KILL, KILL + 8) -
      0.12 * swell(e, LAND + 1, LAND + 8, LAND + 9, LAND + 26) +
      0.012 * drift(e, v, 2) * on,
    // Shoved off him, and back at him; over him for the bite; carried on back as it lands.
    0.06 * push -
      // Over him as he gives way.
      0.1 * on -
      0.03 * down +
      0.05 * swell(e, 84, 101, 103, IN) -
      0.14 * swell(e, IN - 8, IN, KILL, KILL + 8) +
      0.08 * swell(e, LAND - 4, LAND + 4, LAND + 6, LAND + 24),
  ];
  const q = spine(pose, BACK, e, w, {
    breath: 0.035 * breathe(e, v) * swell(e, LAND + 10, LAND + 30, END - 30, END),
    also: x => {
      const [s, d] = pull(x, v);
      return [0.3 * d - 0.3 * shove(x - 1, v), -0.3 * s - 0.12 * weight(x - 5, v)];
    },
    twist: -0.2 * pull(e + 1, v)[0] + 0.03 * ring(e, LAND, 26),
    nod: 0.4,
    shift: mix([0, 0, 0], shift, w),
    move,
    was,
  });
  // Its toes closed round his thighs: the right one on the leg he has behind him, steeper.
  for (const [foot, a] of [
    [J.FOOT_L, 0.35],
    [J.FOOT_R, 0.5],
  ]) {
    q.rot[foot] = mul(q.rot[foot], axis(X, -a * on * w));
  }
  return q;
};

/** Its tail, `rest` when it only hangs, through the kill: up as it leaps, swung against its weight, whipped by the bite. */
export const trailing = (rest: Lash, e: number, v: number): Lash => {
  const w = swell(e, 6, 20, END - 40, END);
  if (!w) {
    return rest;
  }
  // Nearly still once it has landed.
  const alive = 1 - ease(clamp((e - LAND + 12) / 24));
  const calm = 0.12 * (1 - alive) * breathe(e - 20, v);
  // Late on the body, and the tip later still: the S of `coil`.
  const side =
    -0.75 * weight(e - 5, v) - 0.5 * ring(e, IN + 2, 34) + 0.35 * alive * drift(e, v, 6) + calm;
  const coil = 0.4 * (weight(e - 2, v) - weight(e - 9, v)) + 0.22 * alive * drift(e, v, 7);
  const rise =
    0.45 * swell(e, 14, 26, 28, 42) +
    0.3 * swell(e, 84, 102, 104, IN + 2) -
    0.4 * ring(e, IN, 26) -
    0.5 * swell(e, KILL, KILL + 9, KILL + 14, LAND + 6) +
    0.08 * ring(e, LAND, 34) +
    0.12 * alive * drift(e, v, 8);
  return [rest[0], rest[1] + w * side, rest[2], rest[3], rest[4], rest[5] + w * rise, w * coil, 0];
};
