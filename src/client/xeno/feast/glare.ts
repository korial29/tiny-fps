// The xenomorph's eyes on its prey from its bite on (the user, 2026-12-03: its head tipped back at the
// end; calmly on him is scarier): its head stays on him over whatever its back does, through its hop,
// its meal and its crouch, then goes back to the player's look.
import { inv } from '../../body/constants';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { BITE } from '../../body/motion';
import { breathe, swell } from './flex';
import { clamp, ease, num, wrap, X } from './helpers';
import { IN, KILL } from './wrestle';

/** The ticks its head takes to come back to the player's look. */
const [FREE, END] = [KILL + 134, KILL + 204];
/** The furthest down it looks, and how far aside of its body it can, then can no more (radians). */
const LOW = -1;
const SIDE = [1.3, 2.5];

/** How far its head is on its prey on tick `e`, 0 to 1. */
export const glaring = (e: number): number => swell(e, BITE[1] - 8, BITE[1] + 2, FREE, END);

/** How hard it shakes what it bites: less and less once its teeth are in, as it only chews then. */
export const shaking = (e: number): number => 1 - ease(clamp((e - IN + 4) / 16));

/** A head looking `yaw` to its left and `pitch` up. */
const aimed = (yaw: number, pitch: number): Quat => mul(axis([0, 1, 0], yaw), axis(X, pitch));

/** The xenomorph's `pose` `e` ticks into the kill, its head on its prey at `at`, the share `w` of it. */
export const glare = (pose: Pose, at: Vec3, e: number, v: number, w: number): Pose => {
  const s = solve(pose);
  const [head, neck] = [s.pos[J.HEAD], s.rot[J.NECK]];
  const [dx, dy, dz] = [at[0] - head[0], at[1] - head[1], at[2] - head[2]];
  const far = Math.hypot(dx, dz);
  // Right over him, its body's way: there is none to him.
  const aside = wrap(Math.atan2(-dx, -dz) - pose.yaw) * ease(clamp((far - 0.3) / 0.5));
  // Not round its back: it lets go of him as its body turns away.
  const k = w * glaring(e) * (1 - ease(clamp((Math.abs(aside) - SIDE[0]) / (SIDE[1] - SIDE[0]))));
  if (k <= 0) {
    return pose;
  }
  const f = turn(s.rot[J.HEAD], [0, 0, -1]);
  const [yaw, pitch] = [Math.atan2(-f[0], -f[2]), Math.asin(Math.max(Math.min(f[1], 1), -1))];
  // Chewing slowly, its head tilted one way, then the other.
  const chew = 0.015 * Math.sin(0.1 * e) * swell(e, KILL, KILL + 24, KILL + 84, KILL + 132);
  const down = Math.max(Math.atan2(dy, far), LOW) + chew;
  const own = mul(inv(aimed(yaw, pitch)), s.rot[J.HEAD]);
  const to = mul(
    aimed(yaw + wrap(pose.yaw + aside - yaw) * k, num(pitch, down, k)),
    slerp(own, axis([0, 0, 1], 0.07 * breathe(e, v)), k),
  );
  const rot = pose.rot.slice();
  // The neck half of the way.
  const bent = slerp(neck, to, 0.5 * k);
  rot[J.NECK] = mul(inv(s.rot[J.CHEST]), bent);
  rot[J.HEAD] = mul(inv(bent), to);
  return { ...pose, rot };
};
