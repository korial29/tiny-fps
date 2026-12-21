// The pistol in both hands as others see a runner aim and fire it (the user, 2026-12-21): the right
// arm out to the grip before his nose, the left hand closed round the right, the trunk leant into
// the shots, the head behind the sights; pulled in before the chest at a run. Never quite still:
// the grip wanders on seeded noise, each shot kicks it its own way.
import type { PlayerState } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import { wield } from '../body/wield';
import { pointed } from '../gun/held';
import { axes, grip as gripOf } from '../gun/reload';
import { add, basis, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, turn } from '../rig';
import type { Solved } from '../body/types';
import type { Pose } from '../rig';
import { X, Y, Z } from '../gait/maths';
import { drift } from '../ready/life';
import { ease, span } from '../shape/ease';
import {
  BRACE_DRIFT,
  BRACE_KICK,
  BRACE_LEAN,
  BRACE_POLE,
  BRACE_NEAR,
  BRACE_REACH,
  BRACE_SIGHT,
  FREE_ARM,
  EYES,
  BRACE_RUN,
  SUPPORT,
  SUPPORT_LATE,
  SUPPORT_POLE,
} from './data/brace';
import type { Runner } from './types';

/** Whether a runner of `role` holds `p`'s pistol in both hands: the marine and the astronaut. */
export const braces = (p: PlayerState, role: number | undefined): boolean =>
  role !== ROLE.HUNTER && role !== ROLE.NINJA && role !== ROLE.XENO && !p.sided;

/** A shot's own share of the kick, 0.75 to 1.25, from the count of shots. */
const share = (n: number): number => 0.75 + 0.5 * ((Math.imul(n + 17, 0x9e3779b1) >>> 0) / 2 ** 32);

/** How far into a shot's kick he is, 0 to its share: up at once, back down with an ease. */
const kickOf = (r: Runner): number =>
  r.since < BRACE_KICK.secs ? share(r.p.shots) * (1 - ease(r.since / BRACE_KICK.secs)) : 0;

/** The grip and the axes of the pistol held in both hands at `to` on the solved pose `s`, wandering and kicked. */
export const braced = (p: PlayerState, r: Runner, to: Vec3, s: Solved): [Vec3, Vec3[]] => {
  const [right, up, ahead] = basis(p.yaw, p.pitch);
  const speed = Math.min(Math.hypot(p.vx, p.vz) / BRACE_RUN, 1);
  const run = 1 + (BRACE_DRIFT.run - 1) * speed;
  const pull = ease(speed);
  // Under his own eyes as the lean and the head put them, so that the sights stay before them.
  const eye = add(s.pos[J.HEAD], turn(s.rot[J.HEAD], EYES));
  const [x, y] = [0, 1].map(
    i => BRACE_SIGHT[0][i] + (BRACE_SIGHT[1][i] - BRACE_SIGHT[0][i]) * pull,
  );
  const g0 = [0, 1, 2].map(i => eye[i] + right[i] * x + up[i] * y) as Vec3;
  // Out along his look to where the arm's reach (BRACE_REACH) puts it from the shoulder: the gun
  // goes with the body as it leans, the elbow keeps its near straight bend.
  const reach = BRACE_REACH[0] + (BRACE_REACH[1] - BRACE_REACH[0]) * pull;
  const d = [0, 1, 2].map(i => g0[i] - s.pos[J.ARM_R][i]);
  const b = d[0] * ahead[0] + d[1] * ahead[1] + d[2] * ahead[2];
  const c = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - reach * reach;
  const out = b * b - c > 0 ? -b + Math.sqrt(b * b - c) : BRACE_NEAR;
  const g = [0, 1, 2].map(i => g0[i] + ahead[i] * Math.max(out, BRACE_NEAR)) as Vec3;
  const seed = p.id * 13 + 5;
  const [dx, dy, dz] = [0, 1, 2].map(
    i => run * BRACE_DRIFT.at[i] * drift(r.t, seed + 31 * i, BRACE_DRIFT.hz[i]),
  );
  const k = kickOf(r);
  const at = [0, 1, 2].map(
    i =>
      g[i] +
      right[i] * dx +
      up[i] * (dy + k * BRACE_KICK.up) +
      ahead[i] * (dz - k * BRACE_KICK.back),
  ) as Vec3;
  // The muzzle thrown up by the kick: the barrel's way turned up about his right.
  const way = unit([0, 1, 2].map(i => to[i] - at[i]) as Vec3);
  const flip = Math.tan(k * BRACE_KICK.flip);
  const aim = [0, 1, 2].map(i => at[i] + way[i] + up[i] * flip) as Vec3;
  return [at, pointed(at, aim, right, up)];
};

/**
 * The trunk behind the sights, `w` of the way (the aim): the spine and the chest leant forward, the
 * neck forward and the head back up onto the sights, both shoulders forward, the right more. Each
 * on its own slow wave, so that the lean breathes and the left and right are not one.
 */
export const leanIn = (pose: Pose, p: PlayerState, r: Runner, w: number): Pose => {
  if (w < 0.002) {
    return pose;
  }
  const rot = pose.rot.slice();
  const s = p.id * 11 + 3;
  const L = BRACE_LEAN;
  // A turn about X is back: forward is its negative.
  const b = (k: number, i: number) => w * k * (1 + 0.25 * drift(r.t, s + i, 0.41 + 0.07 * i));
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -b(L.spine, 0)));
  rot[J.CHEST] = mul(rot[J.CHEST], axis(X, -b(L.chest, 1)));
  rot[J.NECK] = mul(rot[J.NECK], axis(X, -b(L.neck, 2)));
  rot[J.HEAD] = mul(rot[J.HEAD], axis(X, -b(L.head, 3)));
  rot[J.CLAVICLE_L] = mul(
    rot[J.CLAVICLE_L],
    mul(axis(Y, -b(L.reach[0], 4)), axis(Z, -b(L.shrug[0], 6))),
  );
  rot[J.CLAVICLE_R] = mul(
    rot[J.CLAVICLE_R],
    mul(axis(Y, b(L.reach[1], 5)), axis(Z, b(L.shrug[1], 7))),
  );
  return { ...pose, rot };
};

/** The share of the aim `aim` the left hand is on the grip: later than the right, off it first. */
export const supportOf = (aim: number): number => ease(span(aim, SUPPORT_LATE[0], SUPPORT_LATE[1]));

/**
 * The left hand closed round the right on the pistol's grip, `w` of the way (supportOf()), on the
 * pose `pose` whose right hand holds it (solved `s`); the elbow down and out (SUPPORT_POLE).
 */
export const support = (pose: Pose, s: Solved, p: PlayerState, w: number) => {
  if (w < 0.002) {
    return pose;
  }
  const q = s.rot[J.HAND_R];
  const g = gripOf(s.pos[J.HAND_R], q, 0);
  // The gun's axes as the hand holds it: right, up, and ahead along the barrel.
  const [ax, up, fwd] = axes(q, 0);
  const [x, y, z] = SUPPORT.at;
  const at = [0, 1, 2].map(i => g[i] + ax[i] * x + up[i] * y + fwd[i] * z) as Vec3;
  const [c, sn] = [Math.cos(SUPPORT.rake), Math.sin(SUPPORT.rake)];
  const handle = unit([0, 1, 2].map(i => up[i] * c - fwd[i] * sn) as Vec3);
  const [right, top, ahead] = basis(p.yaw, 0);
  const [px, py, pz] = SUPPORT_POLE;
  const pole = [0, 1, 2].map(i => right[i] * px + top[i] * py + ahead[i] * pz) as Vec3;
  const to = { ...pose, rot: pose.rot.slice() };
  wield(to, s, J.ARM_L, at, handle, pole);
  const rot = pose.rot.slice();
  for (const j of [J.CLAVICLE_L, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
    rot[j] = slerp(pose.rot[j], to.rot[j], w);
  }
  return { ...pose, rot };
};

/** The right elbow's way in the world (BRACE_POLE): out from the near straight arm, and down. */
export const braceElbow = (p: PlayerState): Vec3 => {
  const [right, top, ahead] = basis(p.yaw, 0);
  const [x, y, z] = BRACE_POLE;
  return unit([0, 1, 2].map(i => right[i] * x + top[i] * y + ahead[i] * z) as Vec3);
};

/**
 * The free left arm of one holding the pistol in one hand (the Hunter), `w` of the way: it is not
 * left on its idle's single wave while he aims, but drifts on seeded noise of its own at each joint
 * (FREE_ARM), the elbow a little bent, the fist a little turned.
 */
export const loosen = (pose: Pose, p: PlayerState, r: Runner, w: number): Pose => {
  if (w < 0.002) {
    return pose;
  }
  const rot = pose.rot.slice();
  const s = p.id * 17 + 9;
  const [amp, hz] = [FREE_ARM.amp, FREE_ARM.hz];
  const n = (i: number) => w * amp[i] * drift(r.t, s + 7 * i, hz[i]);
  rot[J.ARM_L] = mul(rot[J.ARM_L], mul(axis(X, n(0)), axis(Z, n(1))));
  rot[J.FOREARM_L] = mul(rot[J.FOREARM_L], axis(X, w * FREE_ARM.bend + n(2)));
  rot[J.HAND_L] = mul(rot[J.HAND_L], mul(axis(X, n(3)), axis(Y, n(4))));
  return { ...pose, rot };
};
