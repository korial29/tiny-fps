// The xenomorph's glory kill as drawn (the user, 2026-11-16: it climbs onto its prey and eats his
// head; not as high as his chest, its head over his, its knees bent as knees bend): after its dash
// it lunges into him and climbs a little on him, its feet on his thighs, its claws over his
// shoulders, leaning over his head, rears its head back and bites; he bends back under it, his
// hands up against its chest. After the kill it lets go of him as he falls. Poses only: the host
// still holds the two a metre apart and nothing of it is on the wire. Pure, no DOM.
import { GLORY_TICKS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { BITE } from '../../body/motion';
import { reach } from '../../body/reach';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve } from '../../rig';
import type { Pose } from '../../rig';
import { FEAST } from './constants';
import { clamp, ease, facing, off, seized, wrap, X } from './helpers';

/** How far onto its prey the xenomorph is with `lock` ticks of its glory kill left: 0 on its feet, 1 on him. */
export const mounted = (lock: number): number =>
  ease(clamp((GLORY_TICKS - lock - FEAST.LEAP[0]) / FEAST.LEAP[1]));

/**
 * The xenomorph's `pose` on its prey, whose feet are at `prey`, by the share `m` (mounted()): turned
 * to him and up on him, its feet on his thighs, its claws over his shoulders, leaning over his head.
 * `size` is his body's to a man's (Kit size): its holds and its climb go with it.
 */
export const seize = (pose: Pose, prey: Vec3, m: number, sway = 0, hop = 0, size = 1): Pose => {
  if (m <= 0) {
    return pose;
  }
  const [yaw, f, r] = facing(pose.at, prey);
  const rot = pose.rot.slice();
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis(X, FEAST.UPRIGHT * m));
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * m, rot };
  // The whole of it from where it is up to him, and up on him.
  const pelvis = solve(q).pos[J.PELVIS];
  const want = off(prey, r, f, 0, -FEAST.CLING * size, 0);
  const lift = FEAST.LIFT + FEAST.CLAWS[2] * (size - 1);
  q.at = [0, 1, 2].map(i => q.at[i] + (i == 1 ? lift : want[i] - pelvis[i]) * m) as Vec3;
  // Rocked to its right and back (swaying()): aside and leaning. Off him after the kill, a hop
  // back on an arc (`hop`, 0 to 1 and back), the back leaning away.
  q.at = off(q.at, r, f, FEAST.SWAY[0] * sway, 0, FEAST.HOP * hop);
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis(X, 0.3 * hop));
  rot[J.PELVIS] = mul(axis([0, 0, 1], -FEAST.SWAY[1] * sway), rot[J.PELVIS]);
  // On a bigger prey (Kit size: the Hunter), its holds on him to his scale.
  const [feet, claws] = [FEAST.FEET, FEAST.CLAWS].map(v => v.map(c => c * size));
  // Off him, its feet push off and its claws let go over the first half of the hop.
  const g = hop ? m * (1 - ease(clamp((0.9 - m) / 0.4))) : m;
  const s = solve(q);
  for (const [side, thigh, arm] of [
    [-1, J.THIGH_L, J.ARM_L],
    [1, J.THIGH_R, J.ARM_R],
  ]) {
    seized(
      q,
      thigh,
      off(prey, r, f, side * feet[0], -feet[1], feet[2]),
      off([0, 0, 0], r, f, 0.6 * side, 1, 0.4),
      g,
      s,
    );
    // The elbows out and back.
    seized(
      q,
      arm,
      off(prey, r, f, side * claws[0], -claws[1], claws[2]),
      off([0, 0, 0], r, f, side, -0.5, -0.4),
      g,
      s,
    );
  }
  return q;
};

/**
 * The prey's `pose` under the xenomorph whose feet are at `eater`, by the share `m`: turned to it,
 * bent back with his hips sunk, his feet where they were, his arms raised against it (his hands on
 * its belly `bust` as drawn, when it is known), jerked
 * back as it seizes him, then fighting it, his head thrown about in panic, at `t` seconds (the
 * user, 2026-11-16), as `strong` (0 to 1) as he still is.
 */
export const clutched = (
  pose: Pose,
  eater: Vec3,
  m: number,
  t = 0,
  bust?: Vec3,
  sway = 0,
  strong = 1,
): Pose => {
  if (m <= 0) {
    return pose;
  }
  const [yaw, f, r] = facing(pose.at, eater);
  const rot = pose.rot.slice();
  FEAST.BEND.forEach((a, i) => (rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, a * m))));
  const [tw, rk, shove] = FEAST.STRUGGLE.map(a => a * m * strong);
  rot[J.SPINE] = mul(
    rot[J.SPINE],
    mul(
      axis(X, FEAST.STARTLE * Math.sin(Math.PI * m)),
      axis([0, 0, 1], rk * Math.sin(4.3 * t + 1)),
    ),
  );
  rot[J.CHEST] = mul(
    rot[J.CHEST],
    axis([0, 1, 0], tw * (0.6 * Math.sin(5.7 * t) + 0.4 * Math.sin(9.1 * t + 2))),
  );
  // Each way at its own pace, so it never repeats the same jerk.
  const [yw, pt, rl] = FEAST.PANIC.map(a => a * m * strong);
  rot[J.HEAD] = mul(
    rot[J.HEAD],
    mul(
      axis([0, 1, 0], yw * (0.7 * Math.sin(11.3 * t) + 0.3 * Math.sin(17.9 * t + 1))),
      mul(axis(X, pt * Math.sin(8.7 * t + 2)), axis([0, 0, 1], rl * Math.sin(6.1 * t + 4))),
    ),
  );
  // Rocked with it, the same way in the world: to his left as it goes to its right.
  rot[J.SPINE] = mul(rot[J.SPINE], axis([0, 0, 1], FEAST.SWAY[1] * sway));
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * m, rot };
  const feet = solve(q);
  q.hips = [q.hips[0] - 0.6 * FEAST.SWAY[0] * sway, q.hips[1] - FEAST.SINK * m, q.hips[2]];
  const s = solve(q);
  for (const [side, thigh, arm] of [
    [-1, J.THIGH_L, J.ARM_L],
    [1, J.THIGH_R, J.ARM_R],
  ]) {
    // Each foot back where it stood, the knee bent ahead.
    reach(q, s, thigh, feet.pos[thigh + 2], f);
    // Raised against it in panic, each hand shoving and clawing at its own time, the elbows down
    // and a little out, as a push bends them (the user, 2026-11-17): on its belly as drawn
    // (`bust`), shoving by pulling back off it, never into it.
    const [lift, wide] = FEAST.CLAW.map(a => a * m * strong);
    const jab = shove * Math.max(Math.sin(7.9 * t + (side - 1) * 1.7), 0);
    const claw = lift * Math.sin(9.7 * t + side * 2.3);
    const sway = wide * Math.sin(6.1 * t + side);
    const [across, out, up] = FEAST.HOLD;
    const push = FEAST.PUSH;
    const to = bust
      ? off(bust, r, f, side * across + sway, -out - jab, up + claw)
      : off(pose.at, r, f, side * push[0] + sway, push[1] - jab, push[2] + claw);
    seized(q, arm, to, off([0, 0, 0], r, f, 0.6 * side, -0.2, -1), m, s);
  }
  return q;
};

/**
 * How hard the xenomorph eats, 0 to 1: from its strike (BITE[1]) to the kill with `lock` ticks
 * left, then `mount` as it lets go of him (lock 0).
 */
export const eating = (lock: number, mount: number): number =>
  lock ? +(GLORY_TICKS - lock >= BITE[1]) * mount : mount;

/** The xenomorph's `pose` with its head shaken left and right, `a` of the way (eating()), at `t` seconds. */
export const chew = (pose: Pose, a: number, t: number): Pose => {
  if (a <= 0) {
    return pose;
  }
  const rot = pose.rot.slice();
  const w = 2 * Math.PI * FEAST.CHEW[1] * t;
  rot[J.NECK] = mul(rot[J.NECK], axis([0, 1, 0], 0.4 * FEAST.CHEW[0] * a * Math.sin(w - 0.6)));
  rot[J.HEAD] = mul(rot[J.HEAD], axis([0, 1, 0], FEAST.CHEW[0] * a * Math.sin(w)));
  return { ...pose, rot };
};

/**
 * How far the two rock as they fight with `lock` ticks of the glory kill left, -1 to 1, times how
 * far it is on him (`m`): on the lock's ticks, which both of them count, so the two go together.
 */
export const swaying = (lock: number, m: number): number =>
  m * Math.sin((2 * Math.PI * FEAST.SWAY[2] * (GLORY_TICKS - lock)) / TICK_HZ);

/**
 * The xenomorph's `pose` turned to its prey at `prey`, `w` of the way, its neck and head with its
 * body rather than after the player's look (the user, 2026-11-17: its head on him all along).
 */
export const intent = (pose: Pose, prey: Vec3, w: number): Pose => {
  if (w <= 0) {
    return pose;
  }
  const [yaw] = facing(pose.at, prey);
  const rot = pose.rot.slice();
  for (const j of [J.NECK, J.HEAD]) {
    rot[j] = slerp(rot[j], [0, 0, 0, 1], w);
  }
  return { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * w, rot };
};

/**
 * The xenomorph's `pose` down in a low hunting crouch, `w` of the way (CROUCH): its hips sunk and
 * back, its feet where they were, its back bent forward and its head kept up, its claws ahead and low.
 */
export const crouch = (pose: Pose, w: number): Pose => {
  if (w <= 0) {
    return pose;
  }
  const [sink, back, spine, chest, neck, ahead, low, across] = FEAST.CROUCH;
  const f = basis(pose.yaw, 0)[2];
  const r = basis(pose.yaw, 0)[0];
  const feet = solve(pose);
  const rot = pose.rot.slice();
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -spine * w));
  rot[J.CHEST] = mul(rot[J.CHEST], axis(X, -chest * w));
  rot[J.NECK] = mul(rot[J.NECK], axis(X, neck * w));
  const q: Pose = {
    ...pose,
    rot,
    hips: [pose.hips[0], pose.hips[1] - sink * w, pose.hips[2] + back * w],
  };
  const s = solve(q);
  for (const [side, thigh, arm] of [
    [-1, J.THIGH_L, J.ARM_L],
    [1, J.THIGH_R, J.ARM_R],
  ]) {
    // The feet where they stood, the knees bent ahead over them.
    reach(q, s, thigh, feet.pos[thigh + 2], f);
    const pelvis = s.pos[J.PELVIS];
    const claw = off([pelvis[0], pose.at[1], pelvis[2]], r, f, side * across, ahead, low);
    seized(q, arm, claw, off([0, 0, 0], r, f, side, -0.3, 0.2), w, s, ease(clamp(1.3 * w)));
  }
  return q;
};
